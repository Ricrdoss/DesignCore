import { hydrateRoot } from "react-dom/client";
import { Legal } from "../Legal.js";

const root = document.getElementById("root")!;
const { page } = root.dataset;
if (page === "privacy" || page === "content-removal")
  hydrateRoot(root, <Legal page={page} />);
