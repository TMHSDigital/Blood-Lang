// Progress lives in localStorage. It can be missing or blocked, and the site works without it.
const KEY = "blood-lang:finished";
const load = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return new Set(Array.isArray(saved) ? saved : []);
  } catch {
    return new Set();
  }
};
const save = (finished) => {
  try {
    localStorage.setItem(KEY, JSON.stringify([...finished]));
    return true;
  } catch {
    return false;
  }
};

const paint = () => {
  const finished = load();
  for (const el of document.querySelectorAll("[data-lesson]")) {
    el.classList.toggle("finished", finished.has(el.dataset.lesson));
  }
  return finished;
};
const finished = paint();
window.addEventListener("pageshow", (e) => e.persisted && paint());

const done = document.getElementById("done");
if (done) {
  const { lesson } = document.querySelector("article").dataset;
  const show = () => {
    const is = load().has(lesson);
    done.textContent = is ? "Finished" : "Mark as finished";
    done.setAttribute("aria-pressed", is);
  };
  done.hidden = false;
  show();
  done.addEventListener("click", () => {
    const now = load();
    if (!now.delete(lesson)) now.add(lesson);
    if (!save(now)) {
      done.textContent = "This browser is not letting the site save progress";
      return;
    }
    paint();
    show();
  });
}

const rows = document.querySelectorAll(".lessons li[data-lesson]");
if (rows.length && finished.size) {
  const count = [...rows].filter((li) => li.classList.contains("finished")).length;
  for (const li of document.querySelectorAll(".lessons .finished b")) {
    li.insertAdjacentHTML("beforeend", '<span class="visually-hidden">, finished</span>');
  }
  const next = [...rows].findIndex((li) => !li.classList.contains("finished"));
  document.getElementById("progress").textContent =
    count === rows.length ? "All ten finished." : `${count} of ${rows.length} finished. Progress is kept in this browser only.`;
  if (next > 0) {
    const start = document.getElementById("start");
    start.href = rows[next].querySelector("a").href;
    start.textContent = `Go to lesson ${next + 1}`;
  }
}

for (const button of document.querySelectorAll(".copy")) {
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(button.previousElementSibling.textContent);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Select and copy it by hand";
    }
    setTimeout(() => (button.textContent = "Copy"), 1800);
  });
}

if (document.getElementById("cells")) import("./cells.js");
