import type { CSSProperties, ComponentType, ReactNode } from 'react';

export interface FolderItem {
  image?: string;
  title?: string;
  alt?: string;
  description?: string;
  content?: ReactNode;
  id?: number;
  slug?: string;
  [key: string]: unknown;
}

export interface FolderProps {
  items?: Array<FolderItem | ReactNode | string | number>;
  label?: string;
  mode?: 'flap' | 'book';
  variant?: 'solid' | 'glass' | 'matte';
  layout?: 'spread' | 'row' | 'stack';
  color?: string;
  paperColor?: string;
  tabPosition?: 'left' | 'center' | 'right';
  size?: number;
  openOn?: 'click' | 'hover';
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  zoomOnClick?: boolean;
  draggable?: boolean;
  peek?: boolean;
  intro?: boolean;
  tilt?: number;
  bounce?: number;
  speed?: number;
  frost?: number;
  closeOnOutsideClick?: boolean;
  theme?: 'light' | 'dark';
  onItemClick?: (item: FolderItem, index: number) => void;
  onItemDrop?: (item: FolderItem, index: number, returnedInside: boolean) => void;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

declare const Folder: ComponentType<FolderProps>;
export default Folder;
