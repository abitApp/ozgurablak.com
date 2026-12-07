import { contact, site } from "@/content/home";

/**
 * Controller identity shared by the privacy policy and the Impressum.
 * `postalAddress` is the provider’s postal address.
 */
export const controller: {
  name: string;
  email: string;
  /** Provider’s postal address, shown on the privacy policy and the Impressum. */
  postalAddress: string;
} = {
  name: site.name,
  email: contact.email,
  postalAddress: "Marc Chagall Str. 114, 40477 Düsseldorf, Deutschland",
};
