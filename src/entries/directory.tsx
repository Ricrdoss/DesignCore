import { hydrateRoot } from "react-dom/client";
import { Directory } from "../Directory.js";
import { Site } from "../Site.js";

hydrateRoot(
  document.getElementById("root")!,
  <Site directory>
    <Directory />
  </Site>,
);
