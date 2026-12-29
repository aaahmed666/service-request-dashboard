import { MessagePage } from "@/components/ui/layout";
import { PageTitle, TextLink } from "@/components/ui/text";
import { ROUTES } from "@/shared/constants";

export default function NotFound() {
  return (
    <MessagePage>
      <PageTitle>Page not found</PageTitle>
      <TextLink href={ROUTES.home} className="underline">Go to the dashboard</TextLink>
    </MessagePage>
  );
}
