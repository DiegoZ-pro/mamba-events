import '../assets/styles/header.css'

export default function Header({ title }) {
  return (
    <div className="header">
      <h2 className="header-title">{title}</h2>
      <div className="header-location">
        Cochabamba, Bolivia
      </div>
    </div>
  )
}