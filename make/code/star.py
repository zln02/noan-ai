"""별 받기 (Python 3). 바구니를 움직여 별을 받고 돌은 피해요.
실행: 파일을 두 번 누르거나, 명령창에서 python star.py  (따로 설치할 것이 없어요)
"""
import random
import tkinter as tk

# ▼ 여기 숫자를 바꾸면 게임이 달라져요
SPEED = 3.0     # 떨어지는 빠르기
COUNT = 5       # 한꺼번에 떨어지는 개수
BASKET = 90     # 바구니 너비
# ▲

WIDTH, HEIGHT = 640, 360


class StarGame:
    """별 받기 게임 한 판을 맡아요."""

    def __init__(self, window: tk.Tk) -> None:
        self.canvas = tk.Canvas(window, width=WIDTH, height=HEIGHT, bg="#16233A", highlightthickness=0)
        self.canvas.pack()
        self.canvas.bind("<Motion>", self.move)
        self.canvas.bind("<Button-1>", self.click)
        self.mouse_x = WIDTH / 2
        self.start()
        self.tick()

    def start(self) -> None:
        """점수와 하트를 처음으로 돌려요."""
        self.x, self.score, self.life = WIDTH / 2, 0, 3
        self.things = [self.drop(-40 - i * 70) for i in range(COUNT)]

    @staticmethod
    def drop(y: float) -> dict:
        """맨 위에서 별(70%)이나 돌(30%)을 떨어뜨려요."""
        return {"x": random.uniform(30, WIDTH - 30), "y": y, "v": random.uniform(0.7, 1.3), "rock": random.random() < 0.3}

    def move(self, event: tk.Event) -> None:
        self.mouse_x = event.x

    def click(self, _event: tk.Event) -> None:
        if self.life <= 0:
            self.start()

    def step(self) -> None:
        """한 걸음: 움직이고, 닿았는지 보고, 점수를 매겨요."""
        self.x += (self.mouse_x - self.x) * 0.35
        for i, thing in enumerate(self.things):
            thing["y"] += SPEED * thing["v"]
            caught = HEIGHT - 46 < thing["y"] < HEIGHT - 16 and abs(thing["x"] - self.x) < BASKET / 2
            if caught:
                if thing["rock"]:
                    self.life -= 1
                else:
                    self.score += 1
            if caught or thing["y"] > HEIGHT + 20:
                self.things[i] = self.drop(-30)

    def draw(self) -> None:
        self.canvas.delete("all")
        for thing in self.things:
            shape, color = ("●", "#9AA6B5") if thing["rock"] else ("★", "#F8DC83")
            self.canvas.create_text(thing["x"], thing["y"], text=shape, fill=color, font=("", 26))
        left, right = self.x - BASKET / 2, self.x + BASKET / 2
        self.canvas.create_polygon(left, HEIGHT - 38, right, HEIGHT - 38, right - 12, HEIGHT - 10, left + 12, HEIGHT - 10, fill="#7DB4F2")
        self.canvas.create_text(16, 18, anchor="w", text=f"별 {self.score}개   하트 {self.life}개", fill="white", font=("", 16, "bold"))
        if self.life <= 0:
            self.canvas.create_text(WIDTH / 2, HEIGHT / 2, text="끝! 누르면 다시 시작해요", fill="white", font=("", 24, "bold"))

    def tick(self) -> None:
        if self.life > 0:
            self.step()
        self.draw()
        self.canvas.after(16, self.tick)  # 1초에 약 60번


if __name__ == "__main__":
    root = tk.Tk()
    root.title("별 받기")
    root.resizable(False, False)
    StarGame(root)
    root.mainloop()
