import {
  InstagramLogoIcon,
  TelegramLogoIcon,
  WhatsappLogoIcon,
  type IconProps,
} from '@phosphor-icons/react';
import type { MessengerId } from '../../config/site';

const ICONS: Record<MessengerId, React.ComponentType<IconProps>> = {
  telegram: TelegramLogoIcon,
  instagram: InstagramLogoIcon,
  whatsapp: WhatsappLogoIcon,
};

export default function MessengerIcon({
  id,
  ...props
}: IconProps & { id: MessengerId }) {
  const Icon = ICONS[id];
  return <Icon aria-hidden {...props} />;
}
