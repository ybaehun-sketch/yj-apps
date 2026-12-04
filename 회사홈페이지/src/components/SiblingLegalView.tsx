import { Link } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";
import { useLanguage } from "@/lib/i18n";
import {
  resolveSiblingLegalLang,
  SIBLING_LEGAL_DOCS,
  type LegalKind,
  type SiblingService,
} from "@/lib/siblings-legal";

export function SiblingLegalView({
  service,
  kind,
}: {
  service: SiblingService;
  kind: LegalKind;
}) {
  const { lang } = useLanguage();
  const resolvedLang = resolveSiblingLegalLang(lang);
  const doc = SIBLING_LEGAL_DOCS[service][kind][resolvedLang];

  return (
    <LegalPage title={doc.title}>
      <p>
        {doc.introPrefix}
        <strong>{doc.serviceName}</strong>(
        <a
          className="text-primary underline"
          href={`https://${doc.domain}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {doc.domain}
        </a>
        ){doc.introSuffix}{" "}
        <Link className="text-primary underline" to={doc.crossLinkTo}>
          {doc.crossLinkLabel}
        </Link>
      </p>

      {doc.sections.map((section) => (
        <section key={section.heading}>
          <h2>{section.heading}</h2>
          {section.paragraphs?.map((text, idx) => (
            <p key={idx}>{text}</p>
          ))}
          {section.bullets && (
            <ul>
              {section.bullets.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          )}
          {section.hasGoogleAdsLinks && doc.googleAdsText && (
            <p>
              {doc.googleAdsText.beforeSettings}
              <a
                className="text-primary underline"
                href="https://adssettings.google.com"
                target="_blank"
                rel="noopener noreferrer"
              >
                {doc.googleAdsText.settingsLabel}
              </a>
              {doc.googleAdsText.between}
              <a
                className="text-primary underline"
                href="https://policies.google.com/technologies/ads"
                target="_blank"
                rel="noopener noreferrer"
              >
                {doc.googleAdsText.policyLabel}
              </a>
              {doc.googleAdsText.afterPolicy}
            </p>
          )}
          {section.hasContactEmail && (
            <p>
              {doc.contactLabel}{" "}
              <a className="text-primary underline" href="mailto:contact@yjstudio.app">
                contact@yjstudio.app
              </a>
            </p>
          )}
        </section>
      ))}
    </LegalPage>
  );
}
