export type BoardInfo = { id: number; name: string; user_id: number }
export type Item = {
  id: number; type: 'note' | 'text' | 'rect' | 'circle'; text: string;
  color: string; x: number; y: number; width: number; height: number
}
export type User = { id: number; email: string }
