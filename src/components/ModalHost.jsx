import { useEffect } from "react";
import { usePortal } from "../context/PortalContext";
import { AvatarPickerModal } from "./modals/AvatarPickerModal";
import { EditProfileModal } from "./modals/EditProfileModal";
import {
  CertificatePreviewModal,
  EventDetailModal,
  FullPassModal,
  RegisterEventModal,
  RegistrationSuccessModal
} from "./modals/EventModals";
import {
  AttendanceModal,
  CertificatesManagerModal,
  ExcelSheetModal,
  FormEditorModal,
  ParticipantsModal,
  PosterStudioModal
} from "./modals/ManageModals";
import { NotificationModal } from "./modals/NotificationModal";
import { BusWizardModal, JoinRideWizardModal, OfferRideWizardModal } from "./modals/TransportWizards";

export function ModalHost() {
  const { modal, closeModal, toast } = usePortal();

  useEffect(() => {
    if (!modal) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") closeModal();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [modal, closeModal]);

  const renderModalContent = () => {
    if (!modal) return null;
    const { type, payload } = modal;
    switch (type) {
      case "eventDetail":
        return <EventDetailModal eventId={payload.eventId} />;
      case "registerEvent":
        return <RegisterEventModal eventId={payload.eventId} />;
      case "registrationSuccess":
        return <RegistrationSuccessModal eventId={payload.eventId} />;
      case "fullPass":
        return <FullPassModal eventId={payload.eventId} />;
      case "certificatePreview":
        return <CertificatePreviewModal eventId={payload.eventId} />;
      case "avatarPicker":
        return <AvatarPickerModal initialTab={payload.tab} />;
      case "editProfile":
        return <EditProfileModal />;
      case "busWizard":
        return <BusWizardModal />;
      case "offerWizard":
        return <OfferRideWizardModal />;
      case "joinWizard":
        return <JoinRideWizardModal rideId={payload.rideId} />;
      case "manageParticipants":
        return <ParticipantsModal eventId={payload.eventId} />;
      case "manageForm":
        return <FormEditorModal eventId={payload.eventId} />;
      case "manageAttendance":
        return <AttendanceModal eventId={payload.eventId} />;
      case "manageCertificates":
        return <CertificatesManagerModal eventId={payload.eventId} />;
      case "manageExcel":
        return <ExcelSheetModal initialEventId={payload.eventId} />;
      case "posterStudio":
        return <PosterStudioModal eventId={payload.eventId} />;
      case "notification":
        return <NotificationModal notification={payload.notification} />;
      default:
        return null;
    }
  };

  return (
    <>
      <div
        id="modal"
        className={`modal ${modal ? "" : "hidden"}`}
        onClick={(e) => {
          if (e.target === e.currentTarget) closeModal();
        }}
      >
        <div
          className="modal-card"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.stopPropagation()}
        >
          <button type="button" className="modal-close" onClick={closeModal} aria-label="Close modal">
            ×
          </button>
          <div id="modalContent">{renderModalContent()}</div>
        </div>
      </div>

      <div id="toast" className={`toast ${toast.visible ? "show" : ""}`} role="status" aria-live="polite">
        {toast.message}
      </div>
    </>
  );
}
