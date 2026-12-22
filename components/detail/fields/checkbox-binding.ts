/** Whether a stored value stands for true: it may arrive as 1/0, "1"/"0" or "true". */
export function isTrue(value: unknown): boolean {
    return value === true || value === 1 || value === '1' || value === 'true'
}
