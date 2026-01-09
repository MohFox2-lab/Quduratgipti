import CBTExam from './pages/CBTExam';
import Home from './pages/Home';
import MockExam from './pages/MockExam';
import QuantitativeSection from './pages/QuantitativeSection';
import Results from './pages/Results';
import Standards from './pages/Standards';
import UploadFiles from './pages/UploadFiles';
import VerbalSection from './pages/VerbalSection';
import __Layout from './Layout.jsx';


export const PAGES = {
    "CBTExam": CBTExam,
    "Home": Home,
    "MockExam": MockExam,
    "QuantitativeSection": QuantitativeSection,
    "Results": Results,
    "Standards": Standards,
    "UploadFiles": UploadFiles,
    "VerbalSection": VerbalSection,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};