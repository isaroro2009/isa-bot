import { LegalDocument } from '@/components/LegalDocument';
import { Button } from '@/components/ui/button';
export function PrivacyPolicyModal({onClose}:{onClose:()=>void}) {
 return <div className="modal-overlay" onClick={onClose}><div className="settings-card privacy-card" role="dialog" aria-modal="true" aria-label="Política de privacidad" onClick={e=>e.stopPropagation()}><h3>Política de privacidad</h3><div className="privacy-body"><LegalDocument kind="privacy"/></div><div className="settings-actions"><Button onClick={onClose}>Entendido</Button></div></div></div>;
}
