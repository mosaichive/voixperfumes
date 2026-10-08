import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { ProductImages } from "./ProductImages";
afterEach(cleanup);
it("keeps the primary visible when an alternate is missing or broken", () => {
  const { container, rerender } = render(<ProductImages image="primary.jpg" name="VOIX" />);
  expect(container.querySelectorAll("img")).toHaveLength(1);
  expect(container.querySelector(".has-alternate")).toBeNull();
  rerender(<ProductImages image="primary.jpg" alternate="hover.jpg" name="VOIX" />);
  const alternate = container.querySelector(".product-images__alternate")!;
  fireEvent.load(alternate);
  expect(container.querySelector(".has-alternate")).not.toBeNull();
  fireEvent.error(alternate);
  expect(container.querySelector(".has-alternate")).toBeNull();
});
it("does not crossfade to a replacement until that image loads", () => {
  const { container, rerender } = render(<ProductImages image="primary.jpg" alternate="one.jpg" name="VOIX" />);
  fireEvent.load(container.querySelector(".product-images__alternate")!);
  rerender(<ProductImages image="primary.jpg" alternate="two.jpg" name="VOIX" />);
  expect(container.querySelector(".has-alternate")).toBeNull();
  fireEvent.load(container.querySelector(".product-images__alternate")!);
  expect(container.querySelector(".has-alternate")).not.toBeNull();
});
