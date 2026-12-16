import { OfficeCleaningPage, officePageMetadata } from "@/components/OfficeCleaningPage";
import { getOfficePage } from "@/lib/officePages";

const page = getOfficePage("office-cleaning-ribble-valley")!;

export const metadata = officePageMetadata(page);

export default function Page() {
  return <OfficeCleaningPage page={page} />;
}
