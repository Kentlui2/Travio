import { createContext, useContext, useState, ReactNode } from 'react'

type CreatePinContextType = {
    isOpen: boolean
    openCreatePin: () => void
    closeCreatePin: () => void
}

const CreatePinContext = createContext<CreatePinContextType | undefined>(undefined)

export function CreatePinProvider({ children }: { children: ReactNode }) {
    const [isOpen, setIsOpen] = useState(false)

    return (
        <CreatePinContext.Provider
            value={{
                isOpen,
                openCreatePin: () => setIsOpen(true),
                closeCreatePin: () => setIsOpen(false),
            }}
        >
            {children}
        </CreatePinContext.Provider>
    )
}

export function useCreatePin() {
    const ctx = useContext(CreatePinContext)
    if (!ctx) throw new Error('useCreatePin must be used within CreatePinProvider')
    return ctx
}