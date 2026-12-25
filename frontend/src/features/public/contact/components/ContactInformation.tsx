
import { ArrowRight, Clock, Mail, MapPin, Phone } from "lucide-react";
import { Link } from "react-router-dom";

import { buttonStyles } from "../../../../components/ui/Button";
import { useBusinessSettings, usePublicContact } from "../../../../app/providers/BusinessSettingsContext";
import { siteInfo } from "../../../../config/site";

function ContactInformation() {
  const { business, loading, error, refreshBusiness } = useBusinessSettings();
  const { phone, email, phoneHref, emailHref } = usePublicContact();

  const rows = [
    {
      icon: MapPin,
      title: "Location",
      value: business?.business_address ?? "",
      href: undefined,
    },
    {
      icon: Phone,
      title: "Phone",
      value: phone,
      href: phoneHref,
    },
    {
      icon: Mail,
      title: "Email",
      value: email,
      href: emailHref,
    },
    {
      icon: Clock,
      title: "Opening hours",
      value: siteInfo.hours,
      href: undefined,
    },
  ].filter((row) => row.value);

  return (
    <section aria-labelledby="contact-info-heading">
      <h2 id="contact-info-heading" className="text-xl font-semibold text-fg">
        Contact information
      </h2>

      {loading && rows.length === 0 && (
        <p role="status" className="mt-4 text-sm text-fg-muted">
          Loading contact information...
        </p>
      )}

      {!loading && error && rows.length === 0 && (
        <div className="mt-4 text-sm">
          <p role="alert" className="text-danger">Contact information is temporarily unavailable.</p>
          <button type="button" className="mt-2 font-semibold text-accent underline" onClick={() => void refreshBusiness()}>
            Retry contact details
          </button>
        </div>
      )}

      {!loading && !error && rows.length === 0 && (
        <p className="mt-2 text-sm leading-6 text-fg-muted">
          Our contact details will be added soon.
        </p>
      )}

      {rows.length > 0 && (
        <ul className="mt-6 space-y-3">
          {rows.map(({ icon: Icon, title, value, href }) => (
            <li
              key={title}
              className="flex items-center gap-4 rounded-xl border border-line bg-card p-4 shadow-sm"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand-red/10 text-accent">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>

              <div className="min-w-0 break-words">
                <p className="font-medium text-fg">{title}</p>
                {href ? (
                  <a href={href} className="text-sm text-accent hover:underline">
                    {value}
                  </a>
                ) : (
                  <p className="text-sm text-fg-muted">{value}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6 rounded-xl border border-line bg-surface-alt p-5">
        <h3 className="font-semibold text-fg">Looking for a machine?</h3>

        <p className="mt-1 text-sm text-fg-muted">
          Browse our catalogue and send an enquiry for the model you like.
        </p>

        <Link
          to="/machines"
          className={`${buttonStyles({ variant: "secondary", size: "sm" })} mt-4`}
        >
          Browse machines
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

export default ContactInformation;
