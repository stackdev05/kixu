import { PortalHeader } from "@/components/layout/PortalHeader";
import { Mosaic } from "@/components/mosaic/Mosaic";
import { sampleFullLandingLayout } from "@/lib/mosaic/sample-layout";

export default function LandingPage() {
  return (
    <>
      <PortalHeader />
      <Mosaic items={sampleFullLandingLayout} />
    </>
  );
}
