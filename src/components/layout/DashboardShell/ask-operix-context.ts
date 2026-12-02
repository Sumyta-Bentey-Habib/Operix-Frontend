import { createContext, useContext } from "react";

/**
 * Lets page content open the assistant panel the application shell already owns,
 * without a second panel or duplicated open state. `null` outside the shell, so
 * a page never renders an action that cannot do anything.
 */
export const AskOperixContext = createContext<(() => void) | null>(null);

export const useOpenAskOperix = () => useContext(AskOperixContext);
