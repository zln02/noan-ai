# /// script
# requires-python = ">=3.10"
# dependencies = ["pgserver==0.1.4", "psycopg[binary]==3.3.10"]
# ///
"""uv run --offline tools/test-vote-live.py — temporary local PostgreSQL only."""
import os
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Barrier

import pgserver
import psycopg
from psycopg.types.json import Jsonb

MIGRATIONS = Path(__file__).resolve().parents[1] / "supabase" / "migrations"
CODE = "12345678"  # temporary cluster only
ID, OWNER, SECRET = "a" * 32, "b" * 64, "c" * 32 + "7" * 32
BACKUP, LABELS = "Ab_9-" * 8, "D7_z" * 8
PICK = dict(kind="pick", numbers=[2, 9, 99], total=0, counts=None)
YES = dict(kind="yesno", numbers=[], total=0, counts=None)
READY = dict(phase="ready", practice=False, voters=100, focus=0, races=[PICK, YES])
COUNT = dict(READY, phase="counting", focus=1, races=[
    dict(PICK, total=9, counts=[5, 1, 2, 1]), dict(YES, total=6, counts=[1, 2, 3])])


def install(db):
    db.execute("""create role anon; create role authenticated; create role outsider;
        create schema extensions;
        alter default privileges grant execute on functions to anon, authenticated;
        alter default privileges grant all on tables to anon, authenticated;""")
    board = (MIGRATIONS / "20261202120000_vote_board.sql").read_text()
    if not db.execute("select 1 from pg_available_extensions where name='pgcrypto'").fetchone():
        # Only the three pgcrypto functions used by vote_board are substituted.
        # This deterministic crypt double tests matching and lockout, not bcrypt.
        board = board.replace("create extension if not exists pgcrypto with schema extensions;", "")
        db.execute("""
            create function extensions.gen_salt(text,integer) returns text
              language sql as $$ select 'test'::text $$;
            create function extensions.crypt(text,text) returns text
              language sql strict as $$ select encode(sha256(convert_to($1,'UTF8')), 'hex') $$;
            create function extensions.digest(text,text) returns bytea
              language sql strict as $$ select sha256(convert_to($1,'UTF8')) where $2='sha256' $$;
        """)
        print("pgcrypto unavailable · using test doubles for gen_salt, crypt, digest")
    db.execute(board)
    db.execute((MIGRATIONS / "20261217120000_vote_live.sql").read_text())


def start(db, code=CODE, id_=ID, owner=OWNER, state=READY, secret=SECRET, backup=BACKUP, labels=LABELS):
    return db.execute("""select public.vote_live_start(p_code=>%s, p_id=>%s, p_owner=>%s,
                      p_state=>%s, p_secret=>%s, p_backup=>%s, p_labels=>%s)""",
                      (code, id_, owner, Jsonb(state), secret, backup, labels)).fetchone()[0]


def send(db, seq, state=COUNT, backup=BACKUP, owner=OWNER, next_owner=None, id_=ID):
    args = (id_, owner, seq, Jsonb(state), backup)
    sql = "select public.vote_live_send(p_id=>%s, p_owner=>%s, p_seq=>%s, p_state=>%s, p_backup=>%s"
    if next_owner is not None:
        sql += ", p_next_owner=>%s"
        args += (next_owner,)
    return db.execute(sql + ")", args).fetchone()[0]


def read(db, id_=ID):
    return db.execute("select public.vote_live_read(p_id=>%s)", (id_,)).fetchone()[0]


def resume(db, secret=SECRET, id_=ID):
    return db.execute("select public.vote_live_resume(p_id=>%s,p_secret=>%s)", (id_, secret)).fetchone()[0]


def stop(db, owner=OWNER, id_=ID):
    return db.execute("select public.vote_live_stop(p_id=>%s,p_owner=>%s)", (id_, owner)).fetchone()[0]


def reject(result, reason):
    assert result == {"ok": False, "reason": reason}, (reason, result)


def written(result, seq):
    assert result == dict(ok=True, seq=seq, updated_at=result.get("updated_at")), result
    return datetime.fromisoformat(result["updated_at"])


def check_access(admin, db):
    assert admin.execute("""select relrowsecurity from pg_class
        where oid='private.vote_live'::regclass""").fetchone() == (True,)
    for role in ("anon", "authenticated", "outsider"):
        assert admin.execute("""select has_table_privilege(%s,'private.vote_live','select,insert,update,delete'),
            has_function_privilege(%s,'private.vote_live_valid(jsonb)','execute'),
            has_function_privilege(%s,'private.vote_live_cipher(text,integer)','execute')""",
            (role, role, role)).fetchone() == (False, False, False)
        db.execute(f"set role {role}")
        for sql in ("select * from private.vote_live", "delete from private.vote_live",
                    "select private.vote_live_valid('{}')"):
            try:
                db.execute(sql)
            except psycopg.errors.InsufficientPrivilege:
                pass
            else:
                raise AssertionError((role, sql))
        grants = admin.execute("""select proname, has_function_privilege(%s, oid, 'execute'), prosecdef
            from pg_proc where pronamespace='public'::regnamespace and starts_with(proname,'vote_live_')
            order by proname""", (role,)).fetchall()
        assert grants == [("vote_live_" + name, role != "outsider", True)
                          for name in ("read", "resume", "send", "start", "stop")], grants
    db.execute("set role anon")
    print("PASS RLS, private table, limited RPC grants")


def check_code(admin, db):
    def publish(code):
        return db.execute("select public.vote_board_publish(%s,'board1','test','paper','ready',%s)",
                          (code, OWNER)).fetchone()[0]

    reject(start(db), "not_set")
    admin.execute("select public.vote_board_set_code(%s)", (CODE,))
    for _ in range(8):
        reject(publish("wrong"), "bad_code")
    reject(start(db, code=None), "bad_code")
    reject(start(db, code="wrong"), "bad_code")
    reject(publish(CODE), "locked")
    reject(start(db), "locked")
    admin.execute("update private.vote_board_fail set at = now() - interval '16 minutes'")
    print("PASS shared teacher code and lockout")


def check_resume_lock(admin, db, race):
    target = "1" * 32
    wrong_pin = SECRET[:32] + "0" * 32
    wrong_link = target + SECRET[32:]
    first = start(db, id_=target)
    written(first, 0)

    def lock_state():
        return admin.execute("""select resume_fails, resume_locked_until
            from private.vote_live where id=%s""", (target,)).fetchone()

    def wrong(client):
        return resume(client, wrong_pin, target)

    # Neither the public ID nor a malformed key can consume a PIN attempt.
    for key in [target * 2, wrong_link, SECRET[:-1], SECRET[:32] + "x" * 32] * 3:
        reject(resume(db, key, target), "denied")
    assert lock_state() == (0, None)
    for _ in range(4):
        reject(wrong(db), "denied")
    reject(resume(db, wrong_link, target), "denied")
    assert lock_state() == (4, None)
    assert resume(db, id_=target) == dict(ok=True, seq=0, state=READY, labels=LABELS, backup=BACKUP)
    assert lock_state() == (0, None)

    for _ in range(4):
        reject(wrong(db), "denied")
    before = admin.execute("select clock_timestamp()").fetchone()[0]
    reject(wrong(db), "locked")
    after = admin.execute("select clock_timestamp()").fetchone()[0]
    _, until = lock_state()
    assert before <= until - timedelta(minutes=5) <= after
    reject(resume(db, id_=target), "locked")
    reject(wrong(db), "locked")
    reject(resume(db, wrong_link, target), "denied")
    assert lock_state()[1] == until
    assert read(db, target) == dict(first, state=READY, labels=LABELS)
    assert resume(db)["ok"]  # Another ID using the same test key is unaffected.
    written(send(db, 1, id_=target), 1)
    reject(resume(db, id_=target), "locked")

    # Move the deadline back instead of sleeping. Six simultaneous attempts get four misses.
    admin.execute("update private.vote_live set resume_locked_until = now() where id=%s", (target,))
    results = race(*([wrong] * 6))
    assert results.count(dict(ok=False, reason="denied")) == 4, results
    assert results.count(dict(ok=False, reason="locked")) == 2, results
    admin.execute("update private.vote_live set resume_locked_until = now() where id=%s", (target,))
    assert resume(db, id_=target) == dict(ok=True, seq=1, state=COUNT, labels=LABELS, backup=BACKUP)
    assert lock_state() == (0, None)
    assert stop(db, id_=target) == {"ok": True}
    print("PASS link-scoped PIN lock, fixed five-minute deadline, concurrent attempts and reset")


def check_inputs(db):
    for field, values in {
        "id_": [None, ID.upper(), ID[:-1], ID + "0", "z" * 32],
        "owner": [None, OWNER.upper(), OWNER[:-1], OWNER + "0", SECRET],
        "secret": [None, SECRET.upper(), SECRET[:-1], SECRET + "0"],
        "backup": [None, "x" * 31, "x" * 260001, BACKUP + "="],
        "labels": [None, "x" * 31, "x" * 120001, LABELS + "+"],
        "state": [dict(READY, title="forbidden"), dict(READY, races=[dict(PICK, name="forbidden")])],
    }.items():
        for value in values:
            reject(start(db, **{field: value}), "bad_input")
    reject(read(db), "gone")
    for bad_id in (None, "", "%", ID.upper(), "0" * 32):
        reject(read(db, bad_id), "gone")
    print("PASS start input and exact-id lookup")


def check_state(db):
    invalid = [None, "x", [], {}, True, dict(COUNT, log=[]), dict(COUNT, password="x"),
               dict(COUNT, phase="ready"), dict(COUNT, phase="checking"), dict(COUNT, phase="review")]
    for key in COUNT:
        invalid.append({k: v for k, v in COUNT.items() if k != key})
    for key, values in {
        "phase": [None, 1, "open"], "practice": [None, "true", 0],
        "voters": [None, -1, 0.5, "1", True, 1000001, 10**100],
        "expected": [None, -1, 0.5, "1", True, 1000001, 10**100],
        "delayed": [None, 0, 1, "true", "false", [], {}],
        "focus": [None, -1, 2, 0.1, "0", False],
        "races": [None, {}, [], [None], [1], [PICK] * 21],
    }.items():
        invalid.extend(dict(COUNT, **{key: value}) for value in values)

    race = COUNT["races"][0]
    bad_races = [{k: v for k, v in race.items() if k != key} for key in race]
    bad_races.extend([dict(race, title="x"), dict(race, candidate="x"),
                      dict(YES, numbers=[1]), dict(YES, counts=[0, 0]), dict(YES, counts=[0] * 4),
                      dict(PICK, numbers=list(range(1, 22))), dict(PICK, numbers=[2, 2])])
    for key, values in {
        "total": [None, "9", -1, 9.5, 1000001, 10**100, 10],
        "kind": ["other", None, True],
        "numbers": [None, {}, [], [1, 2], [1, 2, 3, 4], [0, 2, 3], [1, 2, 100],
                    [1, 2, 2], [1, 2, "3"], [1, 2, 3.1], [1, 2, None], [1, 2, True]],
        "counts": [{}, False, "null", [], [9], [9, 0], [9, 0, 0, 0, 0], [10, -1, 0, 0],
                   [9, None, 0, 0], [9, 0, "0", 0], [9, False, 0, 0], [8, 0.5, 0.5, 0], [10**100, 0, 0, 0]],
    }.items():
        bad_races.extend(dict(race, **{key: value}) for value in values)
    invalid.extend(dict(COUNT, races=[YES, bad]) for bad in bad_races)
    for state in invalid:
        reject(send(db, 1, state), "bad_input")
    for seq in (None, -1):
        reject(send(db, seq), "bad_input")
    for backup in (None, "x" * 31, "x" * 260001, BACKUP + "/", BACKUP + "\n", BACKUP + "가"):
        reject(send(db, 1, backup=backup), "bad_input")
    for key in (OWNER[:-1], OWNER.upper(), SECRET, ""):
        reject(send(db, 1, next_owner=key), "bad_input")
    print(f"PASS {len(invalid)} invalid states, seq, backup and key validation")


def check_announcement(db):
    result = dict(PICK, numbers=[2, 9], total=9, counts=[3, 5, 1])
    final = dict(READY, phase="announced", voters=9, expected=9, races=[result])
    hidden = dict(final, phase="counting", delayed=True, races=[dict(result, counts=None)])
    review = dict(hidden, phase="review")
    ready = dict(READY, delayed=True, expected=0, races=[dict(PICK, numbers=[2, 9])])

    written(start(db, state=dict(ready, delayed=False, expected=1000000)), 0)
    for invalid in [
        {k: v for k, v in final.items() if k != "expected"},
        dict(final, expected=8), dict(final, expected=10), dict(final, voters=8),
        dict(final, races=[result, result]),
        dict(final, expected=0, races=[dict(result, total=0, counts=[0, 0, 0])]),
        dict(final, races=[dict(YES, total=9, counts=[3, 5, 1])]),
        dict(final, races=[COUNT["races"][0]]),
        dict(final, races=[dict(result, numbers=[2], counts=[8, 1])]),
    ]:
        reject(send(db, 1, invalid), "bad_input")
    for counts in (None, [4, 4, 1], [3, 5, 0], [3, 6], [3, 5, 1, 0],
                   [3, "5", 1], [3.5, 4.5, 1], [-1, 9, 1]):
        reject(send(db, 1, dict(final, races=[dict(result, counts=counts)])), "bad_input")

    reject(send(db, 1, hidden), "bad_input")
    written(send(db, 1, ready), 1)
    for phase in ("counting", "closed", "review"):
        reject(send(db, 2, dict(final, delayed=True, phase=phase)), "bad_input")
    written(send(db, 2, hidden), 2)
    assert read(db)["state"] == hidden
    reject(send(db, 3, dict(hidden, delayed=False)), "bad_input")
    reject(send(db, 3, dict(final, phase="counting")), "bad_input")
    written(send(db, 3, ready), 3)
    reject(send(db, 4, dict(ready, delayed=False)), "bad_input")
    written(send(db, 4, review), 4)
    assert read(db)["state"] == review
    reject(send(db, 5, final), "bad_input")
    announced = dict(final, delayed=True)
    published = send(db, 5, announced)
    written(published, 5)
    assert send(db, 5, announced) == published
    for changed in (review, dict(announced, voters=10),
                    dict(announced, races=[dict(result, counts=[5, 3, 1])])):
        reject(send(db, 6, changed, next_owner="d" * 64), "bad_input")
    assert read(db) == dict(published, state=announced, labels=LABELS)
    new_owner = "e" * 64
    written(send(db, 6, announced, BACKUP + "x", next_owner=new_owner), 6)
    assert resume(db) == dict(ok=True, seq=6, state=announced, labels=LABELS, backup=BACKUP + "x")
    reject(send(db, 7, review, owner=new_owner), "bad_input")
    assert stop(db, new_owner) == {"ok": True}

    # An existing broadcast may start in counting with the default delayed=false.
    written(start(db, state=COUNT), 0)
    written(send(db, 1, dict(COUNT, delayed=False)), 1)
    reject(send(db, 2, hidden), "bad_input")
    written(send(db, 2, dict(review, delayed=False)), 2)
    written(send(db, 3, dict(final, voters=0)), 3)
    assert stop(db) == {"ok": True}
    print("PASS delayed counting, review, announcement validation, final state lock and handoff")


def check(uri):
    def connect():
        return psycopg.connect(uri, autocommit=True, options="-c statement_timeout=10000")

    def race(*calls):
        barrier = Barrier(len(calls), timeout=8)

        def run(call):
            with connect() as client:
                client.execute("set role authenticated")
                barrier.wait()
                return call(client)

        with ThreadPoolExecutor(max_workers=len(calls)) as pool:
            return list(pool.map(run, calls))

    with connect() as admin, connect() as db:
        install(admin)
        check_access(admin, db)
        check_code(admin, db)
        check_inputs(db)
        check_announcement(db)

        first = start(db)
        created = written(first, 0)
        assert start(db) == first
        reject(start(db, owner="d" * 64), "taken")
        reject(start(db, secret="e" * 64), "taken")
        assert admin.execute("select owner_hash,admin_hash,secret_hash,expires_at from private.vote_live").fetchone() == (
            sha256(OWNER.encode()).digest(), sha256(SECRET[:32].encode()).digest(),
            sha256(SECRET.encode()).digest(), created + timedelta(hours=24))
        check_resume_lock(admin, db, race)
        assert db.execute("select * from public.vote_board_list()").fetchall() == []
        check_state(db)
        assert read(db) == dict(first, state=READY, labels=LABELS)
        assert resume(db) == dict(ok=True, seq=0, state=READY, labels=LABELS, backup=BACKUP)
        for key in (None, "", SECRET.upper(), OWNER, "e" * 64):
            reject(resume(db, key), "denied")
        for key in (None, "", OWNER.upper(), SECRET, "e" * 64):
            reject(send(db, 1, owner=key), "denied")
            reject(stop(db, key), "denied")
        reject(send(db, 2), "conflict")
        assert send(db, 0, READY) == first
        a, b = race(lambda c: send(c, 1), lambda c: send(c, 1))
        assert written(a, 1) >= created and a == b
        assert send(db, 1, dict(reversed(list(COUNT.items())))) == a
        reject(send(db, 1, READY), "conflict")
        reject(send(db, 1, backup=BACKUP + "x"), "conflict")
        reject(send(db, 1, next_owner="d" * 64), "conflict")
        reject(send(db, 0, READY), "conflict")
        reject(start(db), "taken")
        assert read(db) == dict(a, state=COUNT, labels=LABELS)
        print("PASS hash storage, read/resume separation, authorization, retry and conflict")

        checking = dict(READY, phase="checking", races=[dict(PICK, total=9), dict(YES, total=6)])
        results = race(lambda c: send(c, 2, checking, "X" * 32),
                       lambda c: send(c, 2, COUNT, "Y" * 32))
        win = [r["ok"] for r in results].index(True)
        written(results[win], 2)
        reject(results[1 - win], "conflict")
        assert resume(db) == dict(ok=True, seq=2, state=[checking, COUNT][win], labels=LABELS,
                                  backup="XY"[win] * 32)
        owners = ["d" * 64, "e" * 64]
        results = race(lambda c: send(c, 3, checking, "A" * 32, next_owner=owners[0]),
                       lambda c: send(c, 3, checking, "B" * 32, next_owner=owners[1]))
        win = [r["ok"] for r in results].index(True)
        written(results[win], 3)
        reject(results[1 - win], "denied")
        assert read(db) == dict(results[win], state=checking, labels=LABELS)
        assert resume(db) == dict(ok=True, seq=3, state=checking, labels=LABELS, backup="AB"[win] * 32)
        reject(send(db, 3, checking, "AB"[win] * 32, next_owner=owners[win]), "denied")
        for old in (OWNER, owners[1 - win]):
            reject(send(db, 4, owner=old), "denied")
            reject(stop(db, old), "denied")
        maximum = dict(kind="pick", numbers=list(range(80, 100)), total=1000000, counts=[50000] * 20 + [0])
        closed = dict(phase="closed", practice=True, voters=1000000, focus=19, races=[maximum] * 20)
        last = send(db, 4, closed, "Z" * 260000, owner=owners[win])
        written(last, 4)
        assert read(db) == dict(last, state=closed, labels=LABELS)
        assert admin.execute("select expires_at from private.vote_live").fetchall() == [(created + timedelta(hours=24),)]
        print("PASS concurrent updates, atomic key rotation, maximum sizes and fixed expiry")

        assert stop(db, owners[win]) == {"ok": True}
        assert admin.execute("select count(*) from private.vote_live").fetchone() == (0,)
        reject(read(db), "gone")
        reject(send(db, 5, owner=owners[win]), "gone")
        reject(resume(db), "gone")
        reject(stop(db, owners[win]), "gone")
        small = dict(COUNT, voters=0, focus=0, races=[dict(PICK, numbers=[1], counts=[0, 0])])
        written(start(db, state=small, labels="L" * 120000, backup="B" * 260000), 0)
        assert read(db)["labels"] == "L" * 120000 and resume(db)["backup"] == "B" * 260000
        stopped, sent = race(stop, lambda c: send(c, 1))
        assert stopped == {"ok": True}
        if sent["ok"]:
            written(sent, 1)
        else:
            reject(sent, "gone")
        reject(read(db), "gone")
        written(start(db), 0)
        admin.execute("update private.vote_live set expires_at = now()")
        reject(read(db), "gone")
        reject(send(db, 1), "gone")
        reject(resume(db), "gone")
        reject(stop(db), "gone")
        print("PASS deletion and expiry on all RPCs")

        # One free slot after expired rows are purged. At most one concurrent start can win it.
        admin.execute("""insert into private.vote_live
            (id, owner_hash, admin_hash, secret_hash, labels, backup, seq, state, updated_at, expires_at)
            select lpad(to_hex(i),32,'0'), owner_hash, admin_hash, secret_hash, %s, %s, 0, state, now(), now()+interval '1 hour'
            from private.vote_live cross join generate_series(1,199) i""", (LABELS, BACKUP))
        results = race(lambda c: start(c, id_="f" * 32), lambda c: start(c, id_="e" * 32))
        win = [r["ok"] for r in results].index(True)
        written(results[win], 0)
        reject(results[1 - win], "full")
        assert admin.execute("select count(*),count(*) filter(where id=%s) from private.vote_live",
                             (ID,)).fetchone() == (200, 0)
        print("PASS concurrent start limit and expired row cleanup")


if __name__ == "__main__":
    # No inherited libpq service, address or credentials. pgserver uses a local Unix socket.
    for name in list(os.environ):
        if name.startswith("PG"):
            del os.environ[name]
    with TemporaryDirectory() as temp:
        server = pgserver.get_server(Path(temp) / "postgres")
        try:
            check(server.get_uri())
        finally:
            server.cleanup()
