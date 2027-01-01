import { createContext, useContext } from "react";

export interface RichTextNavigation {
  /** Of the openBIS server; its ELN addresses of objects lead to their page. */
  openbisOrigin?: string;
  /** Opens a page of the app; without it, the browser does. */
  navigate?: (href: string) => void;
}

export const RichTextNavigationContext = createContext<RichTextNavigation>({});

/** How rich texts open the pages of objects (`RichTextNavigationProvider`). */
export const useRichTextNavigation = () =>
  useContext(RichTextNavigationContext);
