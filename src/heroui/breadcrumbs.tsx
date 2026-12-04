import * as React from 'react';
import { Utils } from '@nativescript/core';
import { cn } from '@/lib/utils';
import { resolveChildren } from './internal/context';
import { ChevronIcon } from './internal/icons';

const BreadcrumbsContext = React.createContext<{ separator?: React.ReactNode; isDisabled?: boolean }>({});
const ItemPosition = React.createContext<{ isCurrent: boolean; isFirst: boolean }>({ isCurrent: false, isFirst: true });

export type BreadcrumbsProps = React.ComponentProps<'div'> & {
  separator?: React.ReactNode;
  isDisabled?: boolean;
  /** React Aria's `onAction`: called with the pressed item's `id`. */
  onAction?: (id: string | number) => void;
};

const ActionContext = React.createContext<((id: string | number) => void) | undefined>(undefined);

/** The last item is the current page. */
function BreadcrumbsRoot({ separator, isDisabled, onAction, className, children, ...props }: BreadcrumbsProps) {
  const items = React.Children.toArray(children).filter(React.isValidElement);
  return (
    <BreadcrumbsContext.Provider value={{ separator, isDisabled }}>
      <ActionContext.Provider value={onAction}>
        <div className={cn('flex flex-row flex-wrap items-center gap-1.5', className)} {...props}>
          {items.map((child, index) => (
            <ItemPosition.Provider key={child.key ?? index} value={{ isCurrent: index === items.length - 1, isFirst: index === 0 }}>
              {child}
            </ItemPosition.Provider>
          ))}
        </div>
      </ActionContext.Provider>
    </BreadcrumbsContext.Provider>
  );
}

function BreadcrumbsItem({
  id,
  href,
  onPress,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<'div'>, 'id' | 'children'> & {
  id?: string | number;
  href?: string;
  onPress?: (event: any) => void;
  children?: React.ReactNode | ((values: { isCurrent: boolean }) => React.ReactNode);
}) {
  const { separator, isDisabled } = React.useContext(BreadcrumbsContext);
  const { isCurrent, isFirst } = React.useContext(ItemPosition);
  const onAction = React.useContext(ActionContext);
  const content = resolveChildren(children, { isCurrent });
  return (
    <div className="flex flex-row items-center gap-1.5">
      {!isFirst && (separator ?? <ChevronIcon direction="right" className="size-[6] border-muted" boxClassName="size-3" />)}
      <div
        className={cn('flex flex-row items-center gap-1', className)}
        onClick={
          isCurrent || isDisabled
            ? undefined
            : (event: any) => {
                onPress?.(event);
                if (id !== undefined) onAction?.(id);
                if (!onPress && href && /^[a-z][a-z\d+.-]*:/i.test(href)) Utils.openUrl(href);
              }
        }
        {...props}
      >
        {typeof content === 'string' ? (
          <span className={cn('text-sm', isCurrent ? 'font-medium text-foreground' : 'text-muted')}>{content}</span>
        ) : (
          content
        )}
      </div>
    </div>
  );
}

export const Breadcrumbs = Object.assign(BreadcrumbsRoot, { Root: BreadcrumbsRoot, Item: BreadcrumbsItem });
