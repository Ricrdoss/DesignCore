import { hydrateRoot } from "react-dom/client";
import { Home } from "../Home.js";
import { Site } from "../Site.js";

hydrateRoot(
  document.getElementById("root")!,
  <Site>
    <Home />
  </Site>,
);
