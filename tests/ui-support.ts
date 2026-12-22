import { act } from '@testing-library/react'
import { vi } from 'vitest'
import { settle } from '@ui-sdk/core/testing'

/** Lets lazily loaded chunks (Lucide icons, the library's popup halves) and the library's scheduled work land. */
export async function settled(): Promise<void> {
    for (let i = 0; i < 4; i++) {
        await act(async () => {
            await vi.dynamicImportSettled()
            await settle()
            await new Promise((resolve) => setTimeout(resolve, 0))
        })
    }
}
