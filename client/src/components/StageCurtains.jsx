import './StageCurtains.css'

// Red velvet drapes on the left and right edges of the screen, tied back with gold rope,
// so every page looks like it is happening on a stage.
// Only shown on wide screens where there is empty space beside the page (see the CSS).
export default function StageCurtains() {
  return (
    <div className="stage-curtains" aria-hidden="true">
      <div className="stage-drape stage-drape-left">
        <span className="stage-tieback" />
      </div>
      <div className="stage-drape stage-drape-right">
        <span className="stage-tieback" />
      </div>
    </div>
  )
}