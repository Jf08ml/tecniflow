import { SplitHero } from "@/components/brand/SplitHero";
import { LocalBusinessJsonLd } from "@/components/seo/JsonLd";

export default function Home() {
  return (
    <>
      <LocalBusinessJsonLd />
      <SplitHero />
    </>
  );
}
