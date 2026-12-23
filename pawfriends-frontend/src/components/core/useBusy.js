import { useRef, useState } from 'react'

// const [busy, run] = useBusy()
// run(async () => { ... }) does the work once: a second tap while the first is still going is ignored
// (the ref stops it in the same instant; `busy` disables the button and changes its words to "Saving...").
export function useBusy() {
  const [busy, setBusy] = useState(false);
  const going = useRef(false);

  async function run(work) {
    if (going.current) return;
    going.current = true;
    setBusy(true);
    try {
      return await work();
    } finally {
      going.current = false;
      setBusy(false);
    }
  }

  return [busy, run];
}
