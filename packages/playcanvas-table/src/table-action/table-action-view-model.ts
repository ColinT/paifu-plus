export type TableActionButtonViewModel = {
  /** Trust boundary index into the bridge’s pending UI action list. */
  readonly wireIndex: number;
  readonly label: string;
};

export type TableActionBarViewModel = {
  readonly buttons: readonly TableActionButtonViewModel[];
};

export type TableActionScreenViewModel = {
  readonly isRiichiToggleShown: boolean;
  readonly riichiToggleLabel: string;
  readonly bars: readonly TableActionBarViewModel[];
};

export enum TableHandEndOverlayKind {
  Hidden = 'hidden',
  Shown = 'shown',
}

export type TableHandEndOverlayViewModel =
  | { readonly kind: TableHandEndOverlayKind.Hidden }
  | {
      readonly kind: TableHandEndOverlayKind.Shown;
      readonly title: string;
      readonly stepLabel?: string;
      readonly bodyLines: readonly string[];
      readonly advanceButtonLabel: string;
      readonly isAdvanceButtonShown: boolean;
      readonly waitingMessage?: string;
    };

export type TableOverlayViewModel = {
  readonly actions: TableActionScreenViewModel;
  readonly handEnd: TableHandEndOverlayViewModel;
};
