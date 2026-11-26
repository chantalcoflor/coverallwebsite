import SiteNotFound from "./(site)/not-found";
import SiteLayout from "./(site)/layout";

/** Unknown URLs render outside the (site) group, so wrap the 404 in the site chrome. */
export default function NotFound() {
  return (
    <SiteLayout params={Promise.resolve({})}>
      <SiteNotFound />
    </SiteLayout>
  );
}
