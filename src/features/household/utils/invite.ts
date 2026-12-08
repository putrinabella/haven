/** "https://haven.app/invite/<token>" from a token, and back from a pasted link or bare token. */
export const inviteLink = (token: string) =>
  `${window.location.origin}/invite/${token}`;
export const tokenFromInput = (input: string) => {
  const v = input.trim();
  const m = v.match(/\/invite\/([A-Za-z0-9_-]{20,200})/);
  return m ? m[1] : v;
};
