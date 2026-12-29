import { Sprite } from './Sprite'

/** The name of the game, with drops of water for the dots. */
export function Logo() {
  const drop = <span className="logo-i">ı<Sprite name="logo" className="logo-drop" style={{ width: '0.27em', height: 'auto' }} /></span>
  return (
    <h1 aria-label="Willie Water Drop" className="logo">
      <span aria-hidden="true">W{drop}ll{drop}e</span>
      <span aria-hidden="true">Water Drop</span>
    </h1>
  )
}
