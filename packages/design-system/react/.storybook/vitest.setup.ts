import { afterEach, expect } from "vitest";

afterEach((context) => {
  if (context.task.result?.state === "fail") return;

  const target = document.body.lastElementChild;
  if (!(target instanceof HTMLElement)) return;

  expect(target).toMatchSnapshot();
});
