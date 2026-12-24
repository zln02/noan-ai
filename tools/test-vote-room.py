# /// script
# requires-python = ">=3.10"
# dependencies = ["pgserver==0.1.4", "psycopg[binary]==3.3.10"]
# ///
"""uv run --offline tools/test-vote-room.py — temporary local PostgreSQL only."""
import os
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from runpy import run_path
from tempfile import TemporaryDirectory
from threading import Barrier

import pgserver
import psycopg
from psycopg.types.json import Jsonb

LIVE = run_path(str(Path(__file__).with_name("test-vote-live.py")))
MIGRATION = LIVE["MIGRATIONS"] / "20261217190000_vote_room.sql"
ID = "1" * 32
ADMIN, JOIN, OWNER, OTHER_ADMIN, A, B, UNKNOWN = (c * 64 for c in "abcdef0")
PIN, WRONG = "0123", "0124"
LABELS, EDITED = "Ab_9-" * 16, "X7_z-" * 16
EMPTY = [0, 0, 0, 0]


def rpc(db, op, device=None, **fields):
    request = dict(op=op, id=ID, **fields)
    if op == "count":
        request.setdefault("event",f"{int(fields['seq'] or 0):032x}")
        request.setdefault("epoch",0)
    if device is not None:
        request["device"] = device
    query = {"remove": "select public.vote_room_remove(%s)",
             "revise": "select public.vote_room_revise(%s)"}.get(op, "select public.vote_room(%s)")
    result = db.execute(query, (Jsonb(request),)).fetchone()[0]
    assert isinstance(result, dict), (op, result)
    return result


def ok(result, phase, counts=None, seq=None):
    assert result.get("ok") is True and result["phase"] == phase, result
    assert type(result["version"]) is int, result
    if counts is not None:
        assert result["counts"] == counts, (counts, result)
    if seq is not None:
        assert result["mine"]["seq"] == seq, (seq, result)
    return result["version"]


def reject(result):
    assert result.get("ok") is False and isinstance(result.get("reason"), str) and result["reason"], result


def board(db, phase, counts):
    result = rpc(db, "read")
    version = ok(result, phase, None if phase=="review" else counts)
    if phase=="review":
        assert result["counts"] is None
    assert "mine" not in result, result
    for secret in (ADMIN, JOIN, OWNER, OTHER_ADMIN, A, B, PIN):
        assert secret not in str(result), result
    return version


def connect(uri):
    return psycopg.connect(uri, autocommit=True, options="-c statement_timeout=10000")


def race(uri, *requests):
    barrier = Barrier(len(requests), timeout=8)

    def run(request):
        with connect(uri) as client:
            client.execute("set role authenticated")
            barrier.wait()
            return rpc(client, **request)

    with ThreadPoolExecutor(max_workers=len(requests)) as pool:
        return list(pool.map(run, requests))


def check_ready(db):
    ok(rpc(db, "create", OWNER, admin=ADMIN, join=JOIN, pin=PIN, labels=LABELS,
           practice=False, eligible=100), "ready", EMPTY)
    ok(rpc(db, "read", OWNER), "ready", EMPTY, 0)
    reject(rpc(db, "join", UNKNOWN, join=JOIN, pin=WRONG))
    reject(rpc(db, "join", UNKNOWN, admin=ADMIN, pin=WRONG))
    reject(rpc(db, "join", UNKNOWN, admin=JOIN, pin=PIN))
    for device in (A, B):
        ok(rpc(db, "join", device, join=JOIN, pin=PIN), "ready", EMPTY)
        ok(rpc(db, "read", device), "ready", EMPTY, 0)
    ok(rpc(db, "join", OTHER_ADMIN, admin=ADMIN, pin=PIN), "ready", EMPTY)

    v = board(db, "ready", EMPTY)
    edit = dict(labels=EDITED, eligible=5, version=v)
    for device in (A, UNKNOWN, None):
        reject(rpc(db, "edit", device, **edit))
    reject(rpc(db, "count", A, seq=1, kind="a"))
    updated = ok(rpc(db, "edit", OWNER, **edit), "ready", EMPTY)
    assert updated > v
    reject(rpc(db, "edit", OTHER_ADMIN, labels=LABELS, eligible=100, version=v))
    reject(rpc(db, "start", OWNER, signed=5, papers=5, version=v))
    reject(rpc(db, "start", A, signed=5, papers=5, version=updated))
    for signed, papers in [(4, 5), (5, 4), (6, 6), (0, 0), (-1, -1), (1.5, 1.5),
                           ("5", "5"), (True, True), (None, None), (10**100, 10**100)]:
        reject(rpc(db, "start", OWNER, signed=signed, papers=papers, version=updated))
    assert board(db, "ready", EMPTY) == updated
    v = ok(rpc(db, "start", OTHER_ADMIN, signed=5, papers=5, version=updated), "counting", EMPTY)
    reject(rpc(db, "edit", OWNER, labels=LABELS, eligible=100, version=v))
    reject(rpc(db, "review", OWNER, version=v))
    reject(rpc(db, "resolve", OWNER, kind="a", version=v))
    print("PASS PIN, role secrets, edit, stale version and ballot validation")


def check_counts(db, uri):
    for device in (None, UNKNOWN):
        reject(rpc(db, "count", device, seq=1, kind="a"))
    for seq in (0, -1, 2, 1.5, None, True, "1", 10**100):
        reject(rpc(db, "count", A, seq=seq, kind="a"))
    reject(rpc(db, "count", A, seq=1, kind="other"))
    ok(rpc(db, "read", A), "counting", EMPTY, 0)

    first = dict(op="count", device=A, seq=1, kind="a")
    for result in race(uri, first, first):
        ok(result, "counting", [1, 0, 0, 0], 1)
    v = board(db, "counting", [1, 0, 0, 0])
    assert ok(rpc(db, **first), "counting", [1, 0, 0, 0], 1) == v
    reject(rpc(db, "count", B, seq=1, kind="undo"))
    ok(rpc(db, "count", B, seq=1, kind="b"), "counting", [1, 1, 0, 0], 1)
    # B counted last, but A can only undo A's own ballot.
    undo = dict(op="count", device=A, seq=2, kind="undo")
    v = ok(rpc(db, **undo), "counting", [0, 1, 0, 0], 2)
    assert ok(rpc(db, **undo), "counting", [0, 1, 0, 0], 2) == v

    results = race(uri, dict(op="count", device=A, seq=3, kind="a"),
                   dict(op="count", device=B, seq=2, kind="invalid"))
    for result, seq in zip(results, (3, 2)):
        ok(result, "counting", seq=seq)
    counts = [1, 1, 1, 0]
    v = board(db, "counting", counts)
    ok(rpc(db, "read", A), "counting", counts, 3)
    ok(rpc(db, "read", B), "counting", counts, 2)
    reject(rpc(db, "review", OWNER, version=v))
    print("PASS duplicate deliveries, per-device sequence, undo and concurrent counts")

    ok(rpc(db, "count", A, seq=4, kind="hold"), "counting", [1, 1, 1, 1], 4)
    full = [1, 2, 1, 1]
    v = ok(rpc(db, "count", B, seq=3, kind="b"), "counting", full, 3)
    reject(rpc(db, "review", OWNER, version=v))
    reject(rpc(db, "resolve", B, version=v, kind="a"))
    reject(rpc(db, "resolve", OWNER, version=v, kind="hold"))
    assert board(db, "counting", full) == v
    tied = [2, 2, 1, 0]
    v = ok(rpc(db, "resolve", OWNER, version=v, kind="a"), "counting", tied)
    reject(rpc(db, "review", A, version=v))
    reject(rpc(db, "announce", OWNER, version=v, pin=PIN))
    v = ok(rpc(db, "review", OWNER, version=v), "review", tied)
    reject(rpc(db, "announce", OWNER, version=v, pin=PIN))
    reject(rpc(db, "count", B, seq=4, kind="undo"))
    reject(rpc(db, "reopen", A, version=v))
    assert board(db, "review", tied) == v
    ok(rpc(db, "reopen", OWNER, version=v), "counting", tied)
    print("PASS incomplete totals, hold resolution, tied review and reopen")


def check_announcement(db):
    reject(rpc(db, "count", B, seq=4, kind="undo"))
    ok(rpc(db, "count", B, seq=4, kind="undo", epoch=1), "counting", [2, 1, 1, 0], 4)
    final = [3, 1, 1, 0]
    v = ok(rpc(db, "count", B, seq=5, kind="a", epoch=1), "counting", final, 5)
    v = ok(rpc(db, "review", OWNER, version=v), "review", final)
    reject(rpc(db, "announce", B, version=v, pin=PIN))
    reject(rpc(db, "announce", OWNER, version=v, pin=WRONG))
    assert board(db, "review", final) == v
    v = ok(rpc(db, "announce", OWNER, version=v, pin=PIN), "announced", final)
    for op, fields in [
        ("edit", dict(labels=LABELS, eligible=100)), ("start", dict(signed=5, papers=5)),
        ("resolve", dict(kind="b")), ("reopen", {}), ("review", {}),
    ]:
        reject(rpc(db, op, OWNER, version=v, **fields))
    for kind in ("undo", "b"):
        reject(rpc(db, "count", B, seq=6, kind=kind))
    assert board(db, "announced", final) == v
    ok(rpc(db, "read", B), "announced", final, 5)
    print("PASS announcement PIN, final result and write lock")


def check_removal(db, uri):
    v = board(db, "counting", EMPTY)
    reject(rpc(db, "remove", OWNER, kind="a", version=v))
    v = ok(rpc(db, "count", A, seq=1, kind="a"), "counting", [1,0,0,0])
    reject(rpc(db, "remove", OWNER, kind="a", version=v))
    v = ok(rpc(db, "pause", OWNER, version=v), "counting")
    for device in [B, A, None, UNKNOWN]:
        reject(rpc(db, "remove", device, kind="a", version=v))
    for kind in ["invalid", "hold", "b", "undo", None]:
        reject(rpc(db, "remove", OWNER, kind=kind, version=v))
    job = dict(op="remove", device=OWNER, kind="a", version=v)
    results = race(uri, job, dict(job,device=OTHER_ADMIN))
    assert sorted(x["ok"] for x in results) == [False, True]
    reject(rpc(db, **job))
    v = board(db, "counting", EMPTY)
    log = rpc(db,"read",OWNER,log=True)["log"]
    assert [x[2] for x in log].count("remove/a") == 1
    assert rpc(db, "read", A)["mine"]["undo"] is None
    ok(rpc(db, "resume", OWNER, version=v), "counting")
    reject(rpc(db, "count", A, seq=2, kind="undo", epoch=2))
    reject(rpc(db, "count", A, seq=2, kind="invalid", epoch=0))
    print("PASS paused chair correction, concurrent double removal, audit and stale undo")


def check_pin_upgrade(db):
    fields = dict(admin=ADMIN, join=JOIN, labels=LABELS, practice=True, eligible=5)
    db.execute("set role anon")
    old = "625319"
    version = ok(rpc(db, "create", OWNER, pin=old, **fields), "ready")
    db.execute("reset role")
    db.execute((MIGRATION.parent / "20261218031500_vote_room_pin.sql").read_text())
    db.execute("set role anon")
    ok(rpc(db, "join", A, join=JOIN, pin=old), "ready")
    assert rpc(db, "close", OWNER, version=version, pin=old)["ok"]
    for invalid in (None, 1234, "", "123", "음악", "1a23", "1234 ", "1234\n"):
        reject(rpc(db, "create", OWNER, pin=invalid, **fields))
    for valid in ("0000", "123456", "987654321012", "1"*80):
        v = ok(rpc(db, "create", OWNER, pin=valid, **fields), "ready")
        reject(rpc(db, "join", A, join=JOIN, pin=valid[:-1]+"9"))
        ok(rpc(db, "join", A, join=JOIN, pin=valid), "ready")
        reject(rpc(db, "close", OWNER, version=v, pin="0999"))
        assert rpc(db, "close", OWNER, version=v, pin=valid)["ok"]
    ok(rpc(db, "create", OWNER, pin=PIN, **fields), "ready")
    for _ in range(5):
        assert rpc(db, "join", A, join=JOIN, pin=WRONG)["reason"] == "pin"
    assert rpc(db, "join", A, join=JOIN, pin=PIN)["reason"] == "locked"
    db.execute("reset role")
    db.execute("truncate private.vote_room cascade")
    print("PASS existing channel, four or more digits, leading zero, long PIN, malformed PIN, lockout")


def check_revision(db, uri):
    v = ok(rpc(db, "create", OWNER, admin=ADMIN, join=JOIN, pin=PIN, labels=LABELS,
               practice=False, eligible=63), "ready")
    ok(rpc(db, "join", A, join=JOIN, pin=PIN), "ready")
    ok(rpc(db, "join", OTHER_ADMIN, admin=ADMIN, pin=PIN), "ready")
    fields = dict(op="revise", signed=58, papers=58, reason="recount", pin=PIN)
    reject(rpc(db, **fields, device=OWNER, version=v))
    v = ok(rpc(db, "start", OWNER, signed=63, papers=63, version=v), "counting")
    for i, kind in enumerate(("a", "hold", "invalid"), 1):
        v = ok(rpc(db, "count", A, kind=kind, seq=i), "counting")
    reject(rpc(db, **fields, device=OWNER, version=v))
    v = ok(rpc(db, "pause", OWNER, version=v), "counting")
    job = dict(fields, device=OWNER, version=v)
    for dev in (None, UNKNOWN, A):
        reject(rpc(db, **dict(job, device=dev)))
    for x in (None, "58", 58.5, False, 0, 2, -4, 63, 64, 10**100):
        reject(rpc(db, **dict(job, signed=x, papers=x)))
    for bad in (dict(signed=59), dict(papers=None), dict(reason=""), dict(reason="free text"),
                dict(reason=None), dict(version=v-1), dict(pin=None)):
        reject(rpc(db, **dict(job, **bad)))
    for _ in range(5):
        assert rpc(db, **dict(job, pin=WRONG))["reason"] == "pin"
    assert rpc(db, **job)["reason"] == "locked"
    assert rpc(db, "join", A, join=JOIN, pin=PIN)["reason"] == "locked"
    db.execute("reset role")
    db.execute("update private.vote_room set blocked_until=now()-interval '1 minute'")
    db.execute("set role anon")
    assert board(db, "counting", [1,0,1,1]) == v
    results = race(uri, job, dict(job,device=OTHER_ADMIN))
    assert sorted(x["ok"] for x in results) == [False, True]
    reject(rpc(db, **job))
    state = rpc(db, "read", OWNER, log=True)
    v = ok(state, "counting", [1,0,1,1])
    assert state["signed"] == state["papers"] == 58 and state["paused"]
    assert state["eligible"] == 63 and state["epoch"] == 2
    assert [row[2] for row in state["log"] if row[2].startswith("revise/")] == ["revise/63/58/recount"]
    assert "log" not in rpc(db,"read",A,log=True)
    assert "log" not in rpc(db,"read",log=True)
    reject(rpc(db, "count", A, kind="a", seq=4, epoch=2))
    v = ok(rpc(db, **dict(job, signed=59, papers=59, reason="entry", version=v)), "counting")
    v = ok(rpc(db, **dict(job, signed=3, papers=3, reason="register", version=v)), "counting")
    v = ok(rpc(db, "resume", OWNER, version=v), "counting")
    reject(rpc(db, "review", OWNER, version=v))
    v = ok(rpc(db, "resolve", OWNER, kind="a", version=v), "counting", [2,0,1,0])
    v = ok(rpc(db, "review", OWNER, version=v), "review")
    reject(rpc(db, **dict(job, version=v)))
    v = ok(rpc(db, "announce", OWNER, pin=PIN, version=v), "announced")
    reject(rpc(db, **dict(job, version=v)))
    assert board(db, "announced", [2,0,1,0]) == v
    print("PASS paused revision, PIN lockout, chair only, simultaneous edits, history, holds, final lock")


def check_access(db):
    def access(**args):
        return db.execute("select public.vote_room_access(%s)", (Jsonb(args),)).fetchone()[0]

    assert not db.execute("select has_function_privilege('outsider','public.vote_room_access(jsonb)','execute')").fetchone()[0]
    for role in ("anon", "authenticated"):
        assert not db.execute("select has_table_privilege(%s,'private.vote_access','SELECT, INSERT, UPDATE, DELETE')",
                              (role,)).fetchone()[0]
    db.execute("set role anon")
    code = "00150729"
    auth = dict(id=ID, device=OWNER, admin=ADMIN)
    sealed = dict(code=code, salt="a"*32, box="AE__8-"*36)
    fields = dict(admin=ADMIN, join=JOIN, labels=LABELS, practice=True, eligible=5)
    denied = {"ok": False, "reason": "denied"}
    for pin in (PIN, "0"*80):
        v = ok(rpc(db, "create", OWNER, pin=pin, **fields), "ready", EMPTY)
        ok(rpc(db, "join", A, join=JOIN, pin=pin), "ready")
        assert access(op="status", **auth) == dict(ok=True, code=None)
        for bad in (dict(device=A), dict(admin=JOIN), dict(device=UNKNOWN), dict(code="11111"), dict(box=None)):
            assert access(op="register", **{**auth, **sealed, **bad}) == denied
        assert access(op="register", **auth, **sealed) == dict(ok=True, code=code)
        assert access(op="register", **auth, **{**sealed, "code":"99999999"}) == dict(ok=True, code=code)
        assert access(op="status", **{**auth, "device":A}) == denied
        for bad in (None, "1"*5, 150729, "00150728"):
            assert access(op="open", code=bad, pin=pin) == denied
        assert access(op="open", code=code, pin=None) == denied
        db.execute("set role authenticated")
        assert access(op="open", code=code, pin=pin) == dict(ok=True, salt=sealed["salt"], box=sealed["box"])
        for _ in range(5):
            assert access(op="open", code=code, pin=WRONG) == denied
        assert access(op="open", code=code, pin=pin) == denied
        assert ok(rpc(db, "join", OWNER, admin=ADMIN, pin=pin), "ready", EMPTY) == v
        assert rpc(db, "close", OWNER, pin=pin, version=v)["ok"]
        assert access(op="open", code=code, pin=pin) == denied
        db.execute("reset role")
        assert db.execute("select count(*) from private.vote_access").fetchone()[0] == 0
        db.execute("set role anon")
    ok(rpc(db, "create", OWNER, pin=PIN, **fields), "ready")
    assert access(op="register", **auth, **sealed)["ok"]
    other = "2"*32
    assert db.execute("select public.vote_room(%s)", (Jsonb(dict(op="create", id=other, device=OWNER,
                      pin=PIN, **fields)),)).fetchone()[0]["ok"]
    assert access(op="register", **{**auth, "id":other}, **sealed) == dict(ok=False, reason="retry")
    db.execute("reset role")
    db.execute("update private.vote_room set expires_at=now()-interval '1 minute'")
    db.execute("set role anon")
    assert access(op="open", code=code, pin=PIN) == denied
    assert access(op="status", **auth) == denied
    db.execute("reset role")
    db.execute("truncate private.vote_room cascade")
    print("PASS chair entry, helper isolation, PIN lockout, QR fallback, collisions, expiry and removal")


def check_lobby(db):
    def lobby(op="list", **args):
        return db.execute("select public.vote_lobby(%s)", (Jsonb(dict(op=op, **args)),)).fetchone()[0]

    assert not db.execute("select has_function_privilege('outsider','public.vote_lobby(jsonb)','execute')").fetchone()[0]
    for role in ("anon", "authenticated"):
        assert not db.execute("select has_table_privilege(%s,'private.vote_listing','SELECT, INSERT, UPDATE, DELETE')",
                              (role,)).fetchone()[0]
    empty = dict(ok=True, channel=None, channels=[])
    denied = dict(ok=False, reason="denied")
    assert lobby() == empty
    tag, code = "a"*32, "20510729"
    for practice in [True,False]:
        db.execute("set role anon")
        ok(rpc(db, "create", OWNER, pin=PIN, admin=ADMIN, join=JOIN, labels=LABELS,
               practice=practice, eligible=5), "ready", EMPTY)
        desk = dict(salt="a"*32, box="AE__8-"*36)
        wall = dict(salt="b"*32, box="JL__7-"*34)
        p = dict(op="register", id=ID, device=OWNER, admin=ADMIN, code=code, **desk)
        assert db.execute("select public.vote_room_access(%s)",(Jsonb(p),)).fetchone()[0]["ok"]
        db.execute("reset role")
        db.execute("insert into private.vote_listing(room,tag,school,title,wall_salt,wall_box) values (%s,%s,%s,%s,%s,%s)",
                   (ID,tag,"학교","선거",wall["salt"],wall["box"]))
        db.execute("set role anon")
        if practice:
            assert lobby()==empty and lobby("wall",pin=PIN,tag=tag)==denied
            assert rpc(db, "close", OWNER, version=1, pin=PIN)["ok"]
            continue
        first = dict(tag=tag,school="학교",title="선거",phase="ready",paused=False,ref=ID[-5:])
        assert lobby()==dict(ok=True,channel=first,channels=[first])
        second = dict(id="2"*32, device=OTHER_ADMIN, admin=ADMIN, join=JOIN, pin=WRONG,
                      eligible=3, labels=LABELS, practice=False, school="두번째", title="새 선거",
                      tag="c"*32, wall_salt=wall["salt"], wall_box=wall["box"], code="57349162", **desk)
        for bad in [dict(practice=True),dict(wall_box="bad"),dict(school=" "),dict(tag=tag),dict(code=code)]:
            assert not lobby("create",**{**second, **bad})["ok"]
            assert lobby()["channels"]==[first]
            assert db.execute("select public.vote_room(%s)",(Jsonb(dict(op="read", id=second["id"])),)).fetchone()[0]["reason"]=="gone"
        created=lobby("create",**second)
        assert created["ok"] and created["code"]==second["code"] and created["mine"]["admin"]
        assert lobby("create",**second)["version"]==1
        assert not lobby("create",**{**second,"device":UNKNOWN})["ok"]
        assert not lobby("create",**{**second,"tag":"d"*32})["ok"]
        latter=dict(tag=second["tag"],school=second["school"],title=second["title"],phase="ready",paused=False,ref="22222")
        assert lobby()==dict(ok=True,channel=first,channels=[first,latter])
        assert lobby("wall",pin=PIN,tag=second["tag"])==denied
        assert lobby("wall",pin=WRONG,tag=second["tag"])==dict(ok=True,**wall)
        assert lobby("chair",pin=WRONG,tag=second["tag"])==dict(ok=True,code=second["code"],**desk)
        edits=dict(id=second["id"],version=1,eligible=5,school="학교명 수정",title="선거명 수정",labels=EDITED)
        assert lobby("edit",**edits,device=OWNER)==denied
        assert lobby("edit",**edits,device=OTHER_ADMIN)["version"]==2
        assert lobby("edit",**edits,device=OTHER_ADMIN)["reason"]=="changed"
        assert lobby()["channels"]==[first, {**latter,"school":edits["school"],"title":edits["title"]}]
        close=dict(op="close",id=second["id"],device=OTHER_ADMIN,pin=WRONG,version=2)
        assert db.execute("select public.vote_room(%s)",(Jsonb(close),)).fetchone()[0]["ok"]
        assert lobby()["channels"]==[first]
        assert lobby("chair",pin=WRONG,tag=second["tag"])==denied
        assert lobby("register",tag=tag,pin=PIN)==denied
        assert lobby("chair",tag="a",pin=PIN)==denied
        assert lobby("wall",tag=tag)==denied
        assert lobby("wall",tag=tag,pin=PIN)==dict(ok=True,**wall)
        assert lobby("chair",tag=tag,pin=PIN)==dict(ok=True,code=code,**desk)
        assert len(rpc(db,"read",OWNER)["devices"])==1
        for role in ["wall","chair","wall","chair","wall"]:
            assert lobby(role,tag=tag,pin=WRONG)==denied
        assert lobby("chair",tag=tag,pin=PIN)==denied
        assert lobby("wall",tag=tag,pin=PIN)==denied
        assert db.execute("select public.vote_room_access(%s)",(Jsonb(dict(op="open",code=code,pin=PIN)),)).fetchone()[0]==denied
        db.execute("reset role")
        db.execute("update private.vote_room set phase='counting',paused=true")
        assert lobby()["channel"]["paused"] and lobby()["channel"]["phase"]=="counting"
        db.execute("update private.vote_room set expires_at=now()-interval '1 minute'")
        assert lobby()==empty and lobby("chair",tag=tag,pin=PIN)==denied
    db.execute("truncate private.vote_room cascade")
    assert lobby()==empty
    print("PASS featured room isolation, wall vs chair, shared lockout, practice, expiry, cascade")


def check(uri):
    with connect(uri) as db:
        LIVE["install"](db)
        db.execute(MIGRATION.read_text())
        db.execute((MIGRATION.parent / "20261217201000_vote_room_remove.sql").read_text())
        check_pin_upgrade(db)
        db.execute((MIGRATION.parent / "20261220161000_vote_room_access.sql").read_text())
        check_access(db)
        db.execute((MIGRATION.parent / "20261220165500_vote_lobby.sql").read_text())
        db.execute((MIGRATION.parent / "20261220171000_vote_lobby_channels.sql").read_text())
        for rel in ("private.vote_directory","private.vote_channels"):
            assert not db.execute("select has_table_privilege('anon',%s,'SELECT, INSERT, UPDATE, DELETE')",(rel,)).fetchone()[0]
        check_lobby(db)
        db.execute((MIGRATION.parent / "20261220154500_vote_room_revise.sql").read_text())
        db.execute("set role anon")
        check_revision(db, uri)
        db.execute("reset role")
        db.execute("truncate private.vote_room cascade")
        db.execute("set role anon")
        check_ready(db)
        check_counts(db, uri)
        check_announcement(db)
        reject(rpc(db, "remove", OWNER, version=board(db,"announced",[3,1,1,0]),kind="a"))
        db.execute("reset role")
        db.execute("truncate private.vote_room cascade")
        db.execute("set role anon")
        check_ready(db)
        check_removal(db,uri)


if __name__ == "__main__":
    for name in list(os.environ):
        if name.startswith("PG"):
            del os.environ[name]
    with TemporaryDirectory() as temp:
        server = pgserver.get_server(Path(temp) / "postgres")
        try:
            check(server.get_uri())
        finally:
            server.cleanup()
