"use client";

import { useActionState, useTransition, type FormEvent } from "react";

/**
 * Runs a server action from a form WITHOUT clearing the fields afterwards.
 * React 19 resets every field of a `<form action={...}>` once the action finishes, so a visitor who makes one
 * mistake at checkout would lose everything they typed. Submitting through onSubmit avoids that reset.
 * Use: `const { state, pending, onSubmit } = useFormSubmit(action);` then `<form onSubmit={onSubmit}>`.
 */
export function useFormSubmit<S>(action: (prev: S, formData: FormData) => Promise<S>, initial?: S) {
  const [state, run, pending] = useActionState<S, FormData>(action as never, initial as Awaited<S>);
  const [, start] = useTransition();
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Passing the clicked button keeps its name/value in the data (used by Verify / Reject style buttons).
    const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    start(() => { run(data); });
  };
  return { state: state as S, pending, onSubmit };
}
