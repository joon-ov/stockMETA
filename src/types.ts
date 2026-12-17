export const MIN_KEYWORDS = 26
export const MAX_KEYWORDS = 49

export type ImageStatus = 'pending' | 'processing' | 'ready' | 'approved' | 'error'

export interface ImageItem {
  id: string
  filename: string
  path: string
  thumbnail: string
  width: number
  height: number
  sizeKb: number
  status: ImageStatus
  title: string
  keywords: string[]
  category: number | null
  categoryName: string
  errorMessage?: string
  hash?: string
}

export interface CategoryOption {
  id: number
  name: string
}

export const ADOBE_CATEGORIES: CategoryOption[] = [
  { id: 1, name: 'Animals' },
  { id: 2, name: 'Buildings and Architecture' },
  { id: 3, name: 'Business' },
  { id: 4, name: 'Drinks' },
  { id: 5, name: 'The Environment' },
  { id: 6, name: 'States of Mind' },
  { id: 7, name: 'Food' },
  { id: 8, name: 'Graphic Resources' },
  { id: 9, name: 'Hobbies and Leisure' },
  { id: 10, name: 'Industry' },
  { id: 11, name: 'Landscape' },
  { id: 12, name: 'Lifestyle' },
  { id: 13, name: 'People' },
  { id: 14, name: 'Plants and Flowers' },
  { id: 15, name: 'Culture and Religion' },
  { id: 16, name: 'Science' },
  { id: 17, name: 'Social Issues' },
  { id: 18, name: 'Sports' },
  { id: 19, name: 'Technology' },
  { id: 20, name: 'Transport' },
  { id: 21, name: 'Travel' },
]
