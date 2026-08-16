import HomeEditor from './HomeEditor'
import AboutEditor from './AboutEditor'
import ExperienceEditor from './ExperienceEditor'
import EducationEditor from './EducationEditor'
import ProjectsEditor from './ProjectsEditor'
import ContactEditor from './ContactEditor'
import CustomSectionEditor from './CustomSectionEditor'

export const EDITORS_BY_TYPE = {
  home: HomeEditor,
  about: AboutEditor,
  experience: ExperienceEditor,
  education: EducationEditor,
  projects: ProjectsEditor,
  contact: ContactEditor,
  custom: CustomSectionEditor,
}

export function getEditorForType(type) {
  return EDITORS_BY_TYPE[type] || CustomSectionEditor
}
