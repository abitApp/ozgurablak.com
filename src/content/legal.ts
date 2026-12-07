import { contact, site } from "@/content/home";

/**
 * LOCAL ENTRY REQUIRED before production.
 * Set `postalAddress` to the controller’s real postal address.
 * Leave it empty until then. Do not invent an address, and do not render
 * a placeholder street or city on the public site.
 */
export const controller: {
  name: string;
  email: string;
  /** Empty until the real postal address is entered locally. */
  postalAddress: string;
} = {
  name: site.name,
  email: contact.email,
  postalAddress: "",
};
