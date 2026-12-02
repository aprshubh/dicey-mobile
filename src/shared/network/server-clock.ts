let serverClockOffsetMs = 0;

export const syncServerClock = (serverTime?: string): void => {
  if (!serverTime) return;
  const parsed = Date.parse(serverTime);
  if (Number.isFinite(parsed)) {
    serverClockOffsetMs = parsed - Date.now();
  }
};

export const getServerNowMs = (): number => Date.now() + serverClockOffsetMs;
