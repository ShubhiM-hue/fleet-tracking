import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs))
export const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-US')
export const genId = () => Math.random().toString(36).slice(2, 9)
