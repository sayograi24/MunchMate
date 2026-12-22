import { Mail } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

import { useAuth } from "../../../app/providers/AuthProvider";
import Container from "../../../components/layout/Container";
import PageHeader from "../../../components/layout/PageHeader";
import { buttonStyles } from "../../../components/ui/Button";
import Reveal from "../../../components/ui/Reveal";
import { usePageTitle } from "../../../utils/usePageTitle";

import ContactInformation from "./components/ContactInformation";
import ContactMessageForm from "./components/ContactMessageForm";
import ContactFaq from "./components/ContactFaq";

function ContactPage() {
  usePageTitle("Contact us");
  const { user, isLoading } = useAuth();
  const location = useLocation();

  return (
    <>
      <Reveal distance={0} duration={400}>
        <PageHeader
          icon={Mail}
          title={
            <>
              Contact <span className="text-accent">us</span>
            </>
          }
          description="Have a question about our vending machines or services? Send us a message and our team will get back to you."
        />
      </Reveal>

      <Container className="py-12">
      
        <div className="grid gap-10 lg:grid-cols-5">
          <Reveal className="lg:col-span-2">
            <section>
              <ContactInformation />
            </section>
          </Reveal>

          <Reveal delay={80} className="lg:col-span-3">
            <section>
              {!isLoading && user?.role === "Customer" ? (
                <ContactMessageForm key={user.id} name={user.name} email={user.email} />
              ) : (
                <div className="rounded-xl border border-line bg-card p-6 shadow-sm sm:p-8">
                  <h2 className="text-xl font-semibold text-fg">Send us a message</h2>
                  {isLoading ? (
                    <p role="status" className="mt-3 text-sm text-fg-muted">Checking your session…</p>
                  ) : (
                    <>
                      <p className="mt-3 text-sm text-fg-muted">
                        Log in with a customer account to send a message. We’ll reply to the email on that account.
                      </p>
                      <Link to="/login" state={{ from: location }} className={`mt-5 ${buttonStyles()}`}>
                        Log in as a customer
                      </Link>
                    </>
                  )}
                </div>
              )}
            </section>
          </Reveal>
        </div>

        
        <Reveal className="mt-16">
          <section>
            <ContactFaq />
          </section>
        </Reveal>
      </Container>
    </>
  );
}

export default ContactPage;