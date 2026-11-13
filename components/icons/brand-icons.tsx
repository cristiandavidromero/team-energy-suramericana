import { siFacebook, siInstagram, siWhatsapp } from "simple-icons";

import type { SocialNetwork } from "@/content/site";

type IconProps = React.ComponentProps<"svg">;

function SimpleIcon({ path, ...props }: IconProps & { path: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden focusable="false" {...props}>
      <path d={path} />
    </svg>
  );
}

export function WhatsAppIcon(props: IconProps) {
  return <SimpleIcon path={siWhatsapp.path} {...props} />;
}

const socialPaths: Record<SocialNetwork, string> = {
  instagram: siInstagram.path,
  facebook: siFacebook.path,
};

export function SocialIcon({ network, ...props }: IconProps & { network: SocialNetwork }) {
  return <SimpleIcon path={socialPaths[network]} {...props} />;
}
