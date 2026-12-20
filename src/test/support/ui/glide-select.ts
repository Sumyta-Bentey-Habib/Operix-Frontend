import { fireEvent, screen, within } from "@testing-library/react";

/**
 * Test helpers for the shared GlideSelect combobox/listbox portal.
 *
 * The menu is portalled to document.body, so queries go through `screen`
 * rather than a component container.
 */
export const openGlideSelect = (trigger: HTMLElement): HTMLElement => {
  fireEvent.click(trigger);
  const name = trigger.getAttribute("aria-label");
  return screen.getByRole("listbox", name ? { name } : undefined);
};

export const selectGlideOption = (trigger: HTMLElement, optionName: string | RegExp): void => {
  const listbox = openGlideSelect(trigger);
  fireEvent.click(within(listbox).getByRole("option", { name: optionName }));
};
