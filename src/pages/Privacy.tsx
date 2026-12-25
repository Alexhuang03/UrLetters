import { PRIVACY_VERSION } from "../../shared/api.ts";
import { formatDate } from "../components/LetterCard.tsx";
import { legal } from "../data/legal.ts";
import { useLang } from "../i18n/index.ts";
import { privacy } from "../i18n/privacy.ts";

export function Privacy() {
  const lang = useLang();
  const policy = privacy[lang];
  const complete = Object.values(legal).every(Boolean);
  const sections = policy.sections({
    publisher: legal.publisher || policy.missing,
    contact: legal.contact || policy.missing,
    host: legal.host || policy.missing,
  });

  return (
    <article className="policy">
      <h1>{policy.title}</h1>
      <p className="hint">{policy.version(formatDate(Date.parse(`${PRIVACY_VERSION.slice(0, 10)}T12:00`), lang))}</p>
      {!complete && <p className="error">{policy.incomplete}</p>}
      {sections.map(({ title, text, list }) => (
        <section key={title}>
          <h2>{title}</h2>
          {text?.map((p) => <p key={p}>{p}</p>)}
          {list && (
            <dl>
              {list.map(([term, detail]) => (
                <div key={term}>
                  <dt>{term}</dt>
                  <dd>{detail}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      ))}
    </article>
  );
}
