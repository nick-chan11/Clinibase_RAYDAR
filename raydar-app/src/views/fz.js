/**
 * 2.15 text size. Body text follows the "Body text" slider through --k (body size / 14) on #rd; headings follow the
 * "Headings" slider through --fh. fz(13) is 13px at the usual size, scaled with body text, and never under 12px.
 */
export const fz = (n) => 'max(12px, calc(' + n + 'px * var(--k, 1)))';
/** A heading size: the Headings slider plus or minus a few pixels (fh(0) = the panel and step headings). */
export const fh = (d) => (d ? 'calc(var(--fh, 19px) ' + (d < 0 ? '- ' + -d : '+ ' + d) + 'px)' : 'var(--fh, 19px)');
/** The style for #rd: body size, its scale against the usual 14px, and the heading size. */
export const textVars = (S) => ({ fontSize: S.fs, '--k': (S.fs || 14) / 14, '--fh': (S.fh || 19) + 'px' });
