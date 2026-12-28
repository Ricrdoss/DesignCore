import { Icon } from "../icons.js";
import { Cover } from "../Resource.js";
import { useCatalog } from "../catalog.js";

const PICK_IDS = ["paper-shaders", "open-doodles", "three"] as const;

export function Picks() {
  const { record, openDetail } = useCatalog();
  return (
    <section className="chapter" id="picks" aria-labelledby="picks-title">
      <div className="section-head">
        <div>
          <p className="folio">
            <span>04</span> Editor’s selection
          </p>
          <h2 id="picks-title">
            Worth a look<span className="stop">.</span>
          </h2>
        </div>
        <a className="text-link" href="/directory/?category=recent">
          Recently added <Icon name="ArrowUpRight" />
        </a>
      </div>
      <div id="pick-grid">
        {PICK_IDS.map((id) => {
          const resource = record.get(id);
          if (!resource) return null;
          return (
            <button
              key={resource.id}
              type="button"
              data-open={resource.id}
              onClick={() => openDetail(resource.id)}
            >
              <Cover resource={resource} />
              <span className="pick-name">
                {resource.name}
                <Icon name="ArrowUpRight" />
              </span>
              <span className="pick-note">{resource.description}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
