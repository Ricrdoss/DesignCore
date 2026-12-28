import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { Site } from "./Site.js";
import { Home } from "./Home.js";
import { Directory } from "./Directory.js";
import { Legal } from "./Legal.js";
import { NotFound } from "./NotFound.js";

export function renderPage(page: string) {
  switch (page) {
    case "home":
      return renderToString(
        <Site>
          <Home />
        </Site>,
      );
    case "directory":
      return renderToString(
        <Site directory>
          <Directory />
        </Site>,
      );
    case "privacy":
    case "content-removal":
      return renderToString(<Legal page={page} />);
    case "terms":
      return renderToStaticMarkup(<Legal page={page} />);
    case "404":
      return renderToStaticMarkup(<NotFound />);
    default:
      throw new Error("Unknown page " + page);
  }
}
