import React, { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Bike,
  Camera,
  Car,
  CheckCircle2,
  Clock,
  Crosshair,
  Eye,
  FileCheck2,
  History,
  Image as ImageIcon,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Package,
  Phone,
  RotateCcw,
  Route,
  Search,
  ShieldCheck,
  Star,
  Truck,
  User,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

const VASI_LOGO_URL = ""; // Paste your VASI logo URL here later to replace the text mark

const INITIAL_SETTINGS = {
  minPrice: 2500,
  commissionRate: 15, // Hidden from customers & riders; applied to new jobs only
  confirmationHours: 24,
  disputeTargetHours: 24,
  prohibitedGoods: [
    "Passengers or people",
    "Illegal drugs or narcotics",
    "Explosives, weapons, or ammunition",
    "Flammable liquids or hazardous chemicals",
    "Stolen goods or counterfeit currency",
  ],
};

function formatNaira(amount) {
  return `₦${Number(amount || 0).toLocaleString("en-NG")}`;
}

function haversineKm(a, b) {
  if (!a || !b) return 0;
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s1 =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(s1), Math.sqrt(1 - s1));
}

function playAlertChime(enabled) {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(740, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1046, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.09, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  } catch {
    // Ignore autoplay restriction
  }
}

function VehicleIcon({ type, className = "w-5 h-5" }) {
  if (type === "car") return <Car className={className} />;
  if (type === "van") return <Truck className={className} />;
  return <Bike className={className} />;
}

/* ==================== PITCH-BLACK SPLASH SCREEN ==================== */
function BlackSplashScreen({ onFinish }) {
  const [replayCount, setReplayCount] = useState(0);

  return (
    <div
      key={replayCount}
      className="min-h-[100dvh] w-full bg-[#050806] text-white flex flex-col justify-between px-6 pt-safe pb-safe overflow-hidden relative select-none"
    >
      {/* Subtle radial emerald glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(46,125,70,0.16),transparent_65%)]" />

      <div className="flex items-center justify-between pt-3 z-10">
        <span className="text-[11px] font-bold tracking-[0.22em] uppercase text-emerald-400/70">
          Goods Marketplace
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setReplayCount((c) => c + 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/10 active:bg-white/20 text-[11px] font-semibold text-emerald-200 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> Replay
          </button>
          <button
            type="button"
            onClick={onFinish}
            className="px-3 py-1.5 rounded-full bg-white/5 text-[11px] font-semibold text-white/60 hover:text-white cursor-pointer"
          >
            Skip
          </button>
        </div>
      </div>

      {/* Center Stage: Sequential Green Bike -> Car -> Van -> THEGO */}
      <div className="relative flex-1 flex items-center justify-center my-4">
        {/* Horizontal motion track line */}
        <div className="absolute inset-x-4 h-[1px] bg-gradient-to-r from-transparent via-emerald-500/30 to-transparent" />

        {/* 1. Green Bike */}
        <div className="animate-glide-bike absolute inset-x-0 flex flex-col items-center pointer-events-none">
          <div className="relative">
            <div className="w-28 h-28 rounded-[2rem] bg-[#0c1f13] border-2 border-[#34d399] flex items-center justify-center shadow-[0_0_60px_rgba(52,211,153,0.55)]">
              <Bike className="w-14 h-14 text-[#4ade80]" />
            </div>
            <div className="mt-3 text-center">
              <span className="px-3 py-1 rounded-full bg-[#2e7d46]/30 border border-[#34d399]/50 text-[11px] font-extrabold tracking-[0.25em] uppercase text-[#4ade80]">
                Bike
              </span>
            </div>
          </div>
        </div>

        {/* 2. Green Car */}
        <div className="animate-glide-car absolute inset-x-0 flex flex-col items-center pointer-events-none">
          <div className="relative">
            <div className="w-28 h-28 rounded-[2rem] bg-[#0c1f13] border-2 border-[#34d399] flex items-center justify-center shadow-[0_0_60px_rgba(52,211,153,0.55)]">
              <Car className="w-14 h-14 text-[#4ade80]" />
            </div>
            <div className="mt-3 text-center">
              <span className="px-3 py-1 rounded-full bg-[#2e7d46]/30 border border-[#34d399]/50 text-[11px] font-extrabold tracking-[0.25em] uppercase text-[#4ade80]">
                Car
              </span>
            </div>
          </div>
        </div>

        {/* 3. Green Van */}
        <div className="animate-glide-van absolute inset-x-0 flex flex-col items-center pointer-events-none">
          <div className="relative">
            <div className="w-28 h-28 rounded-[2rem] bg-[#0c1f13] border-2 border-[#34d399] flex items-center justify-center shadow-[0_0_60px_rgba(52,211,153,0.55)]">
              <Truck className="w-14 h-14 text-[#4ade80]" />
            </div>
            <div className="mt-3 text-center">
              <span className="px-3 py-1 rounded-full bg-[#2e7d46]/30 border border-[#34d399]/50 text-[11px] font-extrabold tracking-[0.25em] uppercase text-[#4ade80]">
                Van
              </span>
            </div>
          </div>
        </div>

        {/* 4. THEGO Brand Reveal */}
        <div className="animate-logo-settle flex flex-col items-center text-center z-10 px-4">
          <div className="text-6xl font-black italic tracking-tighter leading-none">
            <span className="text-white">THE</span>
            <span className="text-[#2e7d46]">GO</span>
          </div>
          <p className="mt-3 text-sm font-medium tracking-wide text-emerald-100/80">
            From Arrival to Doorstep
          </p>
        </div>
      </div>

      <div className="animate-cta-fade pb-4 z-10 space-y-2.5">
        <button
          type="button"
          onClick={onFinish}
          className="w-full py-4 rounded-2xl bg-[#2e7d46] hover:bg-[#1f5f34] active:scale-[0.99] text-white font-bold text-base shadow-[0_10px_30px_rgba(46,125,70,0.4)] transition cursor-pointer"
        >
          Get started
        </button>
      </div>
    </div>
  );
}

/* ==================== POWERED BY VASI (AUTH FOOTER ONLY) ==================== */
function VasiAuthFooter() {
  return (
    <div className="pt-5 mt-5 border-t border-[#e4e7e4] flex flex-col items-center justify-center text-center">
      {VASI_LOGO_URL ? (
        <img src={VASI_LOGO_URL} alt="VASI" className="h-6 w-auto object-contain" />
      ) : (
        <span className="text-[11px] font-extrabold tracking-[0.24em] uppercase text-[#667085]">
          POWERED BY VASI
        </span>
      )}
    </div>
  );
}

/* ==================== INTERACTIVE LEAFLET MAP ==================== */
function RouteMap({
  pickupCoords,
  dropoffCoords,
  riderCoords,
  pinTarget,
  onMapClick,
  className = "h-full w-full",
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layersRef = useRef({ pickup: null, dropoff: null, rider: null, line: null });

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const center = pickupCoords ? [pickupCoords.lat, pickupCoords.lng] : [6.5244, 3.3792];
    const map = L.map(containerRef.current, {
      zoomControl: false,
      attributionControl: true,
    }).setView(center, 13);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 19,
    }).addTo(map);

    map.on("click", (e) => {
      if (onMapClick) {
        onMapClick({
          lat: Number(e.latlng.lat.toFixed(6)),
          lng: Number(e.latlng.lng.toFixed(6)),
        });
      }
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    Object.values(layersRef.current).forEach((layer) => {
      if (layer) map.removeLayer(layer);
    });

    const bounds = [];

    if (pickupCoords) {
      layersRef.current.pickup = L.circleMarker([pickupCoords.lat, pickupCoords.lng], {
        radius: 9,
        color: "#ffffff",
        weight: 3,
        fillColor: "#2e7d46",
        fillOpacity: 1,
      })
        .bindPopup("Pickup")
        .addTo(map);
      bounds.push([pickupCoords.lat, pickupCoords.lng]);
    }

    if (dropoffCoords) {
      layersRef.current.dropoff = L.circleMarker([dropoffCoords.lat, dropoffCoords.lng], {
        radius: 9,
        color: "#ffffff",
        weight: 3,
        fillColor: "#0f1a13",
        fillOpacity: 1,
      })
        .bindPopup("Drop-off")
        .addTo(map);
      bounds.push([dropoffCoords.lat, dropoffCoords.lng]);
    }

    if (riderCoords) {
      layersRef.current.rider = L.circleMarker([riderCoords.lat, riderCoords.lng], {
        radius: 9,
        color: "#0f1a13",
        weight: 2.5,
        fillColor: "#4ade80",
        fillOpacity: 1,
      })
        .bindPopup("Rider")
        .addTo(map);
      bounds.push([riderCoords.lat, riderCoords.lng]);
    }

    if (pickupCoords && dropoffCoords) {
      layersRef.current.line = L.polyline(
        [
          [pickupCoords.lat, pickupCoords.lng],
          [dropoffCoords.lat, dropoffCoords.lng],
        ],
        {
          color: "#2e7d46",
          weight: 4,
          dashArray: "7, 7",
        }
      ).addTo(map);
    }

    if (bounds.length >= 2) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 14);
    }
  }, [pickupCoords, dropoffCoords, riderCoords]);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div ref={containerRef} className="w-full h-full z-0" />
      {pinTarget && (
        <div className="absolute bottom-3 left-3 z-[400] bg-[#0f1a13]/85 backdrop-blur-xs text-white text-[11px] font-semibold px-3 py-1.5 rounded-full pointer-events-none shadow-sm">
          Tap map to pin {pinTarget === "pickup" ? "Pickup" : "Drop-off"}
        </div>
      )}
    </div>
  );
}

/* ==================== MAIN APP ==================== */
export default function App() {
  // Navigation & session
  const [stage, setStage] = useState("splash"); // splash | auth | rider_kyc | rider_pending | app
  const [authMode, setAuthMode] = useState("signup"); // signup | login | admin_login
  const [selectedSignupRole, setSelectedSignupRole] = useState("customer"); // customer | rider
  const [currentUser, setCurrentUser] = useState(null); // { role: 'customer' | 'rider' | 'admin', name, phone, email }

  const [authInputs, setAuthInputs] = useState({
    name: "",
    phone: "",
    email: "",
    password: "",
  });

  // Global marketplace state (starts clean with zero fake jobs)
  const [settings, setSettings] = useState(INITIAL_SETTINGS);
  const [requests, setRequests] = useState([]);
  const [offers, setOffers] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [auditLog, setAuditLog] = useState([]);
  const [nowTick, setNowTick] = useState(Date.now());

  // Registered riders list (for Admin verification & rider session)
  const [riders, setRiders] = useState([]);
  const [activeRiderId, setActiveRiderId] = useState(null);

  // Rider Verification Onboarding form
  const [kycForm, setKycForm] = useState({
    vehicleType: "bike", // bike | car | van
    plateNumber: "",
    idType: "National ID (NIN) / Driver License",
    idPhoto: "",
    selfiePhoto: "",
    bankName: "",
    accountNumber: "",
    accountName: "",
  });

  // Customer UI state
  const [customerTab, setCustomerTab] = useState("send"); // send | active | history | profile
  const [pinTarget, setPinTarget] = useState("pickup"); // pickup | dropoff
  const [mapSearch, setMapSearch] = useState("");
  const [mapSuggestions, setMapSuggestions] = useState([]);
  const [sendForm, setSendForm] = useState({
    pickupAddress: "",
    pickupCoords: { lat: 6.5244, lng: 3.3792 },
    dropoffAddress: "",
    dropoffCoords: { lat: 6.498, lng: 3.402 },
    goodsDescription: "",
    recipientPhone: "",
    goodsPhoto: "",
    vehicleType: "bike",
    price: "",
    prohibitedAck: false,
  });
  const [editPriceVal, setEditPriceVal] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [ratingVal, setRatingVal] = useState(5);
  const [disputeMsg, setDisputeMsg] = useState("");
  const [disputeFiles, setDisputeFiles] = useState([]);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [addrDraft, setAddrDraft] = useState({ label: "", address: "" });
  const [pwDraft, setPwDraft] = useState({ current: "", next: "", status: "" });

  // Rider UI state
  const [riderTab, setRiderTab] = useState("requests"); // requests | job | history | profile
  const [soundOn, setSoundOn] = useState(true);
  const [raceAlert, setRaceAlert] = useState("");
  const [counterDrafts, setCounterDrafts] = useState({});
  const [pickupPhoto, setPickupPhoto] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [bankUpdate, setBankUpdate] = useState({
    bankName: "",
    accountNumber: "",
    accountName: "",
    password: "",
    msg: "",
  });

  // Admin UI state
  const [adminTab, setAdminTab] = useState("riders"); // riders | deliveries | disputes | settings
  const [inspectRider, setInspectRider] = useState(null);
  const [adminDisputeReason, setAdminDisputeReason] = useState({});

  useEffect(() => {
    const interval = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const currentRider = useMemo(
    () => riders.find((r) => r.id === activeRiderId) || null,
    [riders, activeRiderId]
  );

  function logAudit(actor, action, detail) {
    setAuditLog((prev) => [
      {
        id: `LOG-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        actor,
        action,
        detail,
        at: new Date().toLocaleTimeString(),
      },
      ...prev,
    ]);
  }

  function readImageFile(e, callback) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") callback(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function readMultiImages(e, max = 4) {
    const files = Array.from(e.target.files || []).slice(0, max);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setDisputeFiles((prev) => [...prev, reader.result].slice(0, max));
        }
      };
      reader.readAsDataURL(file);
    });
  }

  /* ==================== AUTH & RIDER VERIFICATION HANDLERS ==================== */
  function handleAuthSubmit(e) {
    e.preventDefault();

    if (authMode === "admin_login") {
      setCurrentUser({
        role: "admin",
        name: "Platform Admin",
        email: authInputs.email,
      });
      setStage("app");
      return;
    }

    if (authMode === "signup") {
      if (selectedSignupRole === "customer") {
        setCurrentUser({
          role: "customer",
          name: authInputs.name.trim(),
          phone: authInputs.phone.trim(),
          email: authInputs.email.trim(),
        });
        setCustomerTab("send");
        setStage("app");
        return;
      }

      // Rider signup -> must complete verification before entering the app
      const newRiderId = `RDR-${Math.floor(1000 + Math.random() * 9000)}`;
      const draftRider = {
        id: newRiderId,
        fullName: authInputs.name.trim(),
        phone: authInputs.phone.trim(),
        email: authInputs.email.trim(),
        vehicleType: "bike",
        plateNumber: "",
        idType: "National ID (NIN) / Driver License",
        idPhoto: "",
        selfiePhoto: "",
        bankName: "",
        accountNumber: "",
        accountName: "",
        verificationStatus: "incomplete", // incomplete | pending | approved | rejected
        suspended: false,
        online: false,
        shareLocation: true,
        rating: 5.0,
        completedCount: 0,
        netEarnings: 0,
        currentCoords: { lat: 6.5244, lng: 3.3792 },
        submittedAt: "",
      };
      setRiders((prev) => [draftRider, ...prev]);
      setActiveRiderId(newRiderId);
      setCurrentUser({
        role: "rider",
        name: draftRider.fullName,
        phone: draftRider.phone,
        email: draftRider.email,
      });
      setStage("rider_kyc");
      return;
    }

    // Login mode
    if (selectedSignupRole === "rider") {
      if (currentRider) {
        if (currentRider.verificationStatus === "incomplete") {
          setStage("rider_kyc");
        } else if (currentRider.verificationStatus !== "approved" || currentRider.suspended) {
          setStage("rider_pending");
        } else {
          setStage("app");
        }
      } else {
        // Create pending rider session if logging into an unverified rider account
        const newRiderId = `RDR-${Math.floor(1000 + Math.random() * 9000)}`;
        const unverified = {
          id: newRiderId,
          fullName: authInputs.email.split("@")[0],
          phone: "",
          email: authInputs.email.trim(),
          vehicleType: "bike",
          plateNumber: "",
          idType: "National ID (NIN) / Driver License",
          idPhoto: "",
          selfiePhoto: "",
          bankName: "",
          accountNumber: "",
          accountName: "",
          verificationStatus: "incomplete",
          suspended: false,
          online: false,
          shareLocation: true,
          rating: 5.0,
          completedCount: 0,
          netEarnings: 0,
          currentCoords: { lat: 6.5244, lng: 3.3792 },
          submittedAt: "",
        };
        setRiders((prev) => [unverified, ...prev]);
        setActiveRiderId(newRiderId);
        setCurrentUser({ role: "rider", name: unverified.fullName, email: unverified.email });
        setStage("rider_kyc");
      }
      return;
    }

    setCurrentUser({
      role: "customer",
      name: authInputs.name.trim() || authInputs.email.split("@")[0],
      phone: authInputs.phone.trim(),
      email: authInputs.email.trim(),
    });
    setStage("app");
  }

  function handleSubmitRiderVerification(e) {
    e.preventDefault();
    if (!kycForm.idPhoto || !kycForm.selfiePhoto) {
      alert("Please upload both your Government ID photo and a clear Selfie before submitting.");
      return;
    }
    if (!kycForm.bankName.trim() || !kycForm.accountNumber.trim() || !kycForm.accountName.trim()) {
      alert("Please complete your payout bank account details.");
      return;
    }

    setRiders((prev) =>
      prev.map((r) =>
        r.id === activeRiderId
          ? {
              ...r,
              vehicleType: kycForm.vehicleType,
              plateNumber: kycForm.plateNumber.trim(),
              idType: kycForm.idType,
              idPhoto: kycForm.idPhoto,
              selfiePhoto: kycForm.selfiePhoto,
              bankName: kycForm.bankName.trim(),
              accountNumber: kycForm.accountNumber.trim(),
              accountName: kycForm.accountName.trim(),
              verificationStatus: "pending",
              submittedAt: new Date().toLocaleTimeString(),
            }
          : r
      )
    );
    logAudit("Rider", "SUBMIT_KYC", `${activeRiderId} submitted ID, selfie & bank details for Admin review`);
    setStage("rider_pending");
  }

  function handleAdminApproveRider(riderId) {
    setRiders((prev) =>
      prev.map((r) =>
        r.id === riderId
          ? { ...r, verificationStatus: "approved", suspended: false }
          : r
      )
    );
    logAudit("Admin", "APPROVE_RIDER", `Verified and approved rider ${riderId}`);
  }

  function handleAdminRejectRider(riderId) {
    setRiders((prev) =>
      prev.map((r) =>
        r.id === riderId
          ? { ...r, verificationStatus: "rejected", online: false }
          : r
      )
    );
    logAudit("Admin", "REJECT_RIDER", `Rejected rider verification for ${riderId}`);
  }

  /* ==================== CUSTOMER ACTIONS ==================== */
  async function handleMapSearch(q) {
    setMapSearch(q);
    if (!q || q.trim().length < 3) {
      setMapSuggestions([]);
      return;
    }
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=4&q=${encodeURIComponent(q)}`
      );
      const list = await res.json();
      setMapSuggestions(Array.isArray(list) ? list : []);
    } catch {
      setMapSuggestions([]);
    }
  }

  function pickMapSuggestion(item) {
    const coords = {
      lat: Number(Number(item.lat).toFixed(6)),
      lng: Number(Number(item.lon).toFixed(6)),
    };
    if (pinTarget === "pickup") {
      setSendForm((f) => ({ ...f, pickupAddress: item.display_name, pickupCoords: coords }));
    } else {
      setSendForm((f) => ({ ...f, dropoffAddress: item.display_name, dropoffCoords: coords }));
    }
    setMapSuggestions([]);
  }

  function locateMe() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        if (pinTarget === "pickup") {
          setSendForm((f) => ({
            ...f,
            pickupCoords: coords,
            pickupAddress: f.pickupAddress || `${coords.lat}, ${coords.lng}`,
          }));
        } else {
          setSendForm((f) => ({
            ...f,
            dropoffCoords: coords,
            dropoffAddress: f.dropoffAddress || `${coords.lat}, ${coords.lng}`,
          }));
        }
      },
      () => {}
    );
  }

  function handlePinMap(coords) {
    if (pinTarget === "pickup") {
      setSendForm((f) => ({
        ...f,
        pickupCoords: coords,
        pickupAddress: f.pickupAddress || `Pinned (${coords.lat}, ${coords.lng})`,
      }));
    } else {
      setSendForm((f) => ({
        ...f,
        dropoffCoords: coords,
        dropoffAddress: f.dropoffAddress || `Pinned (${coords.lat}, ${coords.lng})`,
      }));
    }
  }

  function updateReq(id, fn) {
    setRequests((prev) =>
      prev.map((r) => (r.id === id ? (typeof fn === "function" ? fn(r) : { ...r, ...fn }) : r))
    );
  }

  function handleCreateRequest(e) {
    e.preventDefault();
    const amount = Number(sendForm.price);
    if (!sendForm.pickupAddress.trim() || !sendForm.dropoffAddress.trim() || !sendForm.goodsDescription.trim()) {
      alert("Enter pickup address, drop-off address, and goods description.");
      return;
    }
    if (!Number.isFinite(amount) || amount < settings.minPrice) {
      alert(`Minimum offer price is ${formatNaira(settings.minPrice)}.`);
      return;
    }
    if (!sendForm.prohibitedAck) {
      alert("Confirm this is goods-only and contains no prohibited items.");
      return;
    }

    const req = {
      id: `REQ-${Math.floor(1000 + Math.random() * 9000)}`,
      status: "open",
      pickupAddress: sendForm.pickupAddress.trim(),
      pickupCoords: sendForm.pickupCoords,
      dropoffAddress: sendForm.dropoffAddress.trim(),
      dropoffCoords: sendForm.dropoffCoords,
      goodsDescription: sendForm.goodsDescription.trim(),
      recipientPhone: sendForm.recipientPhone.trim(),
      goodsPhoto: sendForm.goodsPhoto,
      pickupPhoto: "",
      vehicleType: sendForm.vehicleType,
      price: amount,
      createdAt: Date.now(),
      slowMatchFlag: false,
      assignedRiderId: null,
      arrivedAtPickupAt: null,
      deliveryCode: String(Math.floor(1000 + Math.random() * 9000)),
      disputed: false,
      paymentStatus: "unpaid",
      commissionRateSnapshot: settings.commissionRate,
      rating: null,
      messages: [],
      timeline: [{ label: "Request posted", at: new Date().toLocaleTimeString() }],
    };

    setRequests((prev) => [req, ...prev]);
    setCustomerTab("active");
    playAlertChime(soundOn);
    logAudit("Customer", "POST_REQUEST", `Posted ${req.id} (${req.vehicleType}) at ${formatNaira(amount)}`);
    setSendForm((f) => ({
      ...f,
      goodsDescription: "",
      recipientPhone: "",
      goodsPhoto: "",
      price: "",
      prohibitedAck: false,
    }));
  }

  /* ==================== RIDER ACTIONS ==================== */
  function handleAcceptJob(reqId) {
    if (!currentRider || currentRider.verificationStatus !== "approved" || currentRider.suspended || !currentRider.online) {
      alert("Only Admin-approved, active, Online riders can accept requests.");
      return;
    }
    const target = requests.find((r) => r.id === reqId);
    if (!target || target.status !== "open" || target.assignedRiderId) {
      setRaceAlert("Another rider already took this job.");
      return;
    }
    if (target.vehicleType !== currentRider.vehicleType) {
      alert(`Strict vehicle match: this job requires a ${target.vehicleType.toUpperCase()}.`);
      return;
    }

    updateReq(reqId, (r) => {
      if (r.status !== "open" || r.assignedRiderId) return r;
      return {
        ...r,
        status: "assigned",
        assignedRiderId: currentRider.id,
        timeline: [
          ...r.timeline,
          { label: `Rider assigned (${formatNaira(r.price)})`, at: new Date().toLocaleTimeString() },
        ],
      };
    });

    setOffers((prev) =>
      prev.map((o) =>
        o.requestId === reqId && o.status === "pending" ? { ...o, status: "taken_by_other" } : o
      )
    );
    setRaceAlert("");
    setRiderTab("job");
    logAudit("Rider", "ACCEPT_JOB", `${currentRider.id} won ${reqId}`);
  }

  function handleSendCounter(reqId, delta = null) {
    if (!currentRider || currentRider.verificationStatus !== "approved" || currentRider.suspended || !currentRider.online) {
      alert("You must be verified and Online to send counteroffers.");
      return;
    }
    const req = requests.find((r) => r.id === reqId);
    if (!req || req.status !== "open") {
      setRaceAlert("This request is no longer open.");
      return;
    }
    const val = delta !== null ? Number(req.price) + delta : Number(counterDrafts[reqId]);
    if (!Number.isFinite(val) || val < settings.minPrice) {
      alert(`Counteroffer must be at least ${formatNaira(settings.minPrice)}.`);
      return;
    }
    setOffers((prev) => [
      {
        id: `OFF-${Date.now()}`,
        requestId: reqId,
        riderId: currentRider.id,
        amount: val,
        status: "pending",
      },
      ...prev,
    ]);
    setCounterDrafts((prev) => ({ ...prev, [reqId]: "" }));
  }

  const activeCustomerReq = useMemo(
    () =>
      requests.find((r) =>
        ["open", "assigned", "picked_up_awaiting_payment", "in_transit", "delivered_awaiting_confirmation"].includes(
          r.status
        )
      ),
    [requests]
  );

  const activeRiderReq = useMemo(
    () =>
      currentRider
        ? requests.find(
            (r) =>
              r.assignedRiderId === currentRider.id &&
              ["assigned", "picked_up_awaiting_payment", "in_transit", "delivered_awaiting_confirmation"].includes(
                r.status
              )
          )
        : null,
    [requests, currentRider]
  );

  const openJobsForRider = useMemo(
    () =>
      currentRider
        ? requests.filter((r) => r.status === "open" && r.vehicleType === currentRider.vehicleType)
        : [],
    [requests, currentRider]
  );

  /* ==================== STAGE 1: PITCH-BLACK ANIMATED SPLASH ==================== */
  if (stage === "splash") {
    return <BlackSplashScreen onFinish={() => setStage("auth")} />;
  }

  /* ==================== STAGE 2: SIGN UP / LOG IN ==================== */
  if (stage === "auth") {
    return (
      <div className="min-h-[100dvh] w-full bg-[#eef1ee] flex flex-col justify-between px-4 pt-safe pb-safe">
        <div className="w-full max-w-[440px] mx-auto my-auto bg-white rounded-[2rem] border border-[#e4e7e4] p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="text-3xl font-black italic tracking-tight">
                <span className="text-[#0f1a13]">THE</span>
                <span className="text-[#2e7d46]">GO</span>
              </div>
              <p className="text-xs text-[#667085] mt-0.5">From Arrival to Doorstep</p>
            </div>
            <button
              type="button"
              onClick={() => setStage("splash")}
              className="px-3 py-1.5 rounded-full bg-[#eef1ee] text-[11px] font-semibold text-[#0f1a13] cursor-pointer"
            >
              Intro
            </button>
          </div>

          {authMode !== "admin_login" ? (
            <div className="grid grid-cols-2 gap-1.5 bg-[#eef1ee] p-1 rounded-2xl mb-5">
              <button
                type="button"
                onClick={() => setAuthMode("signup")}
                className={`py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  authMode === "signup" ? "bg-white text-[#0f1a13] shadow-xs" : "text-[#667085]"
                }`}
              >
                Create account
              </button>
              <button
                type="button"
                onClick={() => setAuthMode("login")}
                className={`py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  authMode === "login" ? "bg-white text-[#0f1a13] shadow-xs" : "text-[#667085]"
                }`}
              >
                Log in
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between bg-[#e8f3ec] px-3.5 py-2.5 rounded-2xl mb-5">
              <span className="text-xs font-bold text-[#1f5f34]">Admin control access</span>
              <button
                type="button"
                onClick={() => setAuthMode("login")}
                className="text-xs font-semibold text-[#0f1a13] underline cursor-pointer"
              >
                Back
              </button>
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-3.5">
            {authMode !== "admin_login" && (
              <div>
                <label className="block text-xs font-bold mb-1.5">Account type</label>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { id: "customer", label: "Customer", sub: "Send goods" },
                    { id: "rider", label: "Rider", sub: "Deliver goods" },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedSignupRole(item.id)}
                      className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                        selectedSignupRole === item.id
                          ? "border-[#2e7d46] bg-[#e8f3ec]"
                          : "border-[#e4e7e4] bg-white"
                      }`}
                    >
                      <p
                        className={`text-xs font-extrabold ${
                          selectedSignupRole === item.id ? "text-[#1f5f34]" : "text-[#0f1a13]"
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="text-[11px] text-[#667085]">{item.sub}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {authMode === "signup" && (
              <>
                <div>
                  <label className="block text-xs font-bold mb-1">Full legal name</label>
                  <input
                    type="text"
                    required
                    value={authInputs.name}
                    onChange={(e) => setAuthInputs({ ...authInputs, name: e.target.value })}
                    placeholder="Must match government ID for riders"
                    className="w-full px-3.5 py-3 rounded-2xl border border-[#e4e7e4] text-sm focus:outline-none focus:border-[#2e7d46]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Phone number</label>
                  <input
                    type="tel"
                    required
                    value={authInputs.phone}
                    onChange={(e) => setAuthInputs({ ...authInputs, phone: e.target.value })}
                    placeholder="Phone number"
                    className="w-full px-3.5 py-3 rounded-2xl border border-[#e4e7e4] text-sm focus:outline-none focus:border-[#2e7d46]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold mb-1">Email address</label>
              <input
                type="email"
                required
                value={authInputs.email}
                onChange={(e) => setAuthInputs({ ...authInputs, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full px-3.5 py-3 rounded-2xl border border-[#e4e7e4] text-sm focus:outline-none focus:border-[#2e7d46]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Password</label>
              <input
                type="password"
                required
                value={authInputs.password}
                onChange={(e) => setAuthInputs({ ...authInputs, password: e.target.value })}
                placeholder="••••••••"
                className="w-full px-3.5 py-3 rounded-2xl border border-[#e4e7e4] text-sm focus:outline-none focus:border-[#2e7d46]"
              />
            </div>

            {authMode === "signup" && selectedSignupRole === "rider" && (
              <div className="bg-[#e8f3ec] border border-[#2e7d46]/25 rounded-2xl p-3 text-[11px] text-[#1f5f34] font-medium">
                Next step: Upload your Government ID, a live Selfie, vehicle details, and bank
                account for Admin verification before going online.
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-[#2e7d46] hover:bg-[#1f5f34] active:scale-[0.99] text-white font-bold text-sm transition cursor-pointer"
            >
              {authMode === "admin_login"
                ? "Enter Admin Portal"
                : authMode === "signup"
                ? selectedSignupRole === "rider"
                  ? "Continue to Rider Verification"
                  : "Create Customer Account"
                : "Log in"}
            </button>
          </form>

          {authMode !== "admin_login" && (
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => setAuthMode("admin_login")}
                className="text-[11px] font-semibold text-[#667085] hover:text-[#0f1a13] cursor-pointer"
              >
                Admin login
              </button>
            </div>
          )}

          {/* POWERED BY VASI appears ONLY here */}
          <VasiAuthFooter />
        </div>
      </div>
    );
  }

  /* ==================== STAGE 3: MANDATORY RIDER VERIFICATION ==================== */
  if (stage === "rider_kyc") {
    return (
      <div className="min-h-[100dvh] w-full bg-[#eef1ee] px-4 pt-safe pb-safe overflow-y-auto">
        <div className="w-full max-w-[440px] mx-auto my-4 bg-white rounded-[2rem] border border-[#e4e7e4] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#2e7d46]">
                Step 2 of 2 • Rider Verification
              </span>
              <h1 className="text-lg font-extrabold text-[#0f1a13]">Verify your identity</h1>
            </div>
            <button
              type="button"
              onClick={() => setStage("auth")}
              className="p-2 rounded-full bg-[#eef1ee] text-[#0f1a13] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-[#667085]">
            Every rider must pass manual ID, selfie, and bank name verification by THEGO Admin
            before accessing customer delivery requests.
          </p>

          <form onSubmit={handleSubmitRiderVerification} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold mb-1.5">Vehicle category</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "bike", label: "Bike" },
                  { id: "car", label: "Car" },
                  { id: "van", label: "Van" },
                ].map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setKycForm({ ...kycForm, vehicleType: v.id })}
                    className={`py-3 rounded-2xl border flex flex-col items-center gap-1 cursor-pointer ${
                      kycForm.vehicleType === v.id
                        ? "border-[#2e7d46] bg-[#e8f3ec] text-[#1f5f34]"
                        : "border-[#e4e7e4] text-[#0f1a13]"
                    }`}
                  >
                    <VehicleIcon type={v.id} className="w-5 h-5" />
                    <span className="text-xs font-bold">{v.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Plate number (if applicable)</label>
              <input
                type="text"
                value={kycForm.plateNumber}
                onChange={(e) => setKycForm({ ...kycForm, plateNumber: e.target.value })}
                placeholder="e.g. KJA-123-XY"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#e4e7e4] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold mb-1">Government ID</label>
                <label className="h-28 rounded-2xl border-2 border-dashed border-[#2e7d46]/50 bg-[#e8f3ec]/40 flex flex-col items-center justify-center p-2 text-center cursor-pointer overflow-hidden">
                  {kycForm.idPhoto ? (
                    <img
                      src={kycForm.idPhoto}
                      alt="ID"
                      className="w-full h-full object-cover rounded-xl"
                    />
                  ) : (
                    <>
                      <FileCheck2 className="w-6 h-6 text-[#2e7d46] mb-1" />
                      <span className="text-[11px] font-bold text-[#1f5f34]">Upload ID card</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      readImageFile(e, (url) => setKycForm((f) => ({ ...f, idPhoto: url })))
                    }
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Clear Selfie</label>
                <label className="h-28 rounded-2xl border-2 border-dashed border-[#2e7d46]/50 bg-[#e8f3ec]/40 flex flex-col items-center justify-center p-2 text-center cursor-pointer overflow-hidden">
                  {kycForm.selfiePhoto ? (
                    <img
                      src={kycForm.selfiePhoto}
                      alt="Selfie"
                      className="w-full h-full object-cover rounded-xl"
                    />
                  ) : (
                    <>
                      <Camera className="w-6 h-6 text-[#2e7d46] mb-1" />
                      <span className="text-[11px] font-bold text-[#1f5f34]">Upload Selfie</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    capture="user"
                    className="hidden"
                    onChange={(e) =>
                      readImageFile(e, (url) => setKycForm((f) => ({ ...f, selfiePhoto: url })))
                    }
                  />
                </label>
              </div>
            </div>

            <div className="border-t border-[#e4e7e4] pt-3 space-y-2.5">
              <p className="text-xs font-extrabold">Payout bank account</p>
              <input
                type="text"
                required
                value={kycForm.bankName}
                onChange={(e) => setKycForm({ ...kycForm, bankName: e.target.value })}
                placeholder="Bank name"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#e4e7e4] text-sm"
              />
              <input
                type="text"
                required
                value={kycForm.accountNumber}
                onChange={(e) => setKycForm({ ...kycForm, accountNumber: e.target.value })}
                placeholder="10-digit account number"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#e4e7e4] text-sm"
              />
              <input
                type="text"
                required
                value={kycForm.accountName}
                onChange={(e) => setKycForm({ ...kycForm, accountName: e.target.value })}
                placeholder="Account name (must match ID)"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#e4e7e4] text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-[#2e7d46] hover:bg-[#1f5f34] text-white font-bold text-sm cursor-pointer"
            >
              Submit for Admin Approval
            </button>
          </form>
        </div>
      </div>
    );
  }

  /* ==================== STAGE 4: RIDER PENDING APPROVAL GATE ==================== */
  if (stage === "rider_pending") {
    const isRejected = currentRider?.verificationStatus === "rejected";
    const isApproved = currentRider?.verificationStatus === "approved" && !currentRider?.suspended;

    return (
      <div className="min-h-[100dvh] w-full bg-[#eef1ee] flex items-center justify-center px-4 pt-safe pb-safe">
        <div className="w-full max-w-[440px] bg-white rounded-[2rem] border border-[#e4e7e4] p-6 text-center space-y-4">
          <div
            className={`w-16 h-16 rounded-3xl mx-auto flex items-center justify-center ${
              isApproved
                ? "bg-[#e8f3ec] text-[#2e7d46]"
                : isRejected
                ? "bg-red-50 text-[#c0392b]"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            {isApproved ? (
              <BadgeCheck className="w-9 h-9" />
            ) : (
              <ShieldCheck className="w-9 h-9" />
            )}
          </div>

          <div className="space-y-1">
            <h1 className="text-lg font-extrabold">
              {isApproved
                ? "Verification Approved!"
                : isRejected
                ? "Verification Rejected"
                : "Pending Admin Verification"}
            </h1>
            <p className="text-xs text-[#667085] leading-relaxed">
              {isApproved
                ? "Your ID, selfie, and bank account have been verified. You can now go Online and accept delivery requests."
                : isRejected
                ? "Your verification documents did not pass review. Please re-upload clear documents or contact support."
                : "Your documents are locked in review. For marketplace safety, you cannot go Online or view delivery jobs until an Admin verifies your account."}
            </p>
          </div>

          {currentRider && (
            <div className="bg-[#eef1ee] rounded-2xl p-3.5 text-left text-xs space-y-1">
              <p>
                <strong>Rider:</strong> {currentRider.fullName} ({currentRider.id})
              </p>
              <p>
                <strong>Vehicle:</strong> {currentRider.vehicleType.toUpperCase()}{" "}
                {currentRider.plateNumber ? `• ${currentRider.plateNumber}` : ""}
              </p>
              <p>
                <strong>Bank:</strong> {currentRider.bankName} • {currentRider.accountNumber}
              </p>
            </div>
          )}

          {isApproved ? (
            <button
              type="button"
              onClick={() => setStage("app")}
              className="w-full py-3.5 rounded-2xl bg-[#2e7d46] text-white font-bold text-sm cursor-pointer"
            >
              Enter Rider Workspace
            </button>
          ) : (
            <div className="space-y-2">
              {isRejected && (
                <button
                  type="button"
                  onClick={() => setStage("rider_kyc")}
                  className="w-full py-3 rounded-2xl bg-[#2e7d46] text-white font-bold text-xs cursor-pointer"
                >
                  Re-submit Verification
                </button>
              )}
              <button
                type="button"
                onClick={() => setStage("auth")}
                className="w-full py-3 rounded-2xl bg-[#eef1ee] text-[#0f1a13] font-bold text-xs cursor-pointer"
              >
                Back to Sign in
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ==================== STAGE 5: ROLE-BASED MOBILE APP ==================== */
  const roleType = currentUser?.role || "customer";

  const totalCommissionEarned = requests
    .filter((r) => r.paymentStatus === "released" || r.paymentStatus === "split")
    .reduce((sum, r) => {
      const comm = Math.round((r.price * r.commissionRateSnapshot) / 100);
      return sum + (r.paymentStatus === "split" ? Math.round(comm / 2) : comm);
    }, 0);

  const activeCommission = requests
    .filter((r) => r.paymentStatus === "held")
    .reduce((sum, r) => sum + Math.round((r.price * r.commissionRateSnapshot) / 100), 0);

  return (
    <div className="min-h-[100dvh] w-full bg-[#eef1ee] text-[#0f1a13] flex flex-col items-center">
      {/* ==================== CUSTOMER APP ==================== */}
      {roleType === "customer" && (
        <div className="w-full max-w-[460px] flex-1 flex flex-col pb-20">
          {customerTab === "send" && (
            <div className="flex flex-col">
              {/* Edge-to-Edge Full-Feel Map Top Section (52dvh) */}
              <div className="relative h-[52dvh] min-h-[300px] w-full">
                <RouteMap
                  pickupCoords={sendForm.pickupCoords}
                  dropoffCoords={sendForm.dropoffCoords}
                  pinTarget={pinTarget}
                  onMapClick={handlePinMap}
                  className="h-full w-full"
                />

                {/* Floating App Header & Search Pills */}
                <div className="absolute top-0 inset-x-0 z-[450] px-3 pt-safe space-y-2 pointer-events-none">
                  <div className="mt-2 bg-white/95 backdrop-blur-md rounded-2xl px-3.5 py-2.5 shadow-md border border-[#e4e7e4] flex items-center justify-between pointer-events-auto">
                    <div className="text-xl font-black italic tracking-tight">
                      <span className="text-[#0f1a13]">THE</span>
                      <span className="text-[#2e7d46]">GO</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[#0f1a13]">
                        Hi, {currentUser?.name?.split(" ")[0] || "there"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setStage("auth")}
                        className="p-1.5 rounded-xl bg-[#eef1ee] text-[#667085] cursor-pointer"
                        title="Log out"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="bg-white/95 backdrop-blur-md rounded-2xl p-2 shadow-md border border-[#e4e7e4] space-y-1.5 pointer-events-auto">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPinTarget("pickup")}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                          pinTarget === "pickup"
                            ? "bg-[#2e7d46] text-white"
                            : "bg-[#eef1ee] text-[#0f1a13]"
                        }`}
                      >
                        Pickup pin
                      </button>
                      <button
                        type="button"
                        onClick={() => setPinTarget("dropoff")}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                          pinTarget === "dropoff"
                            ? "bg-[#0f1a13] text-white"
                            : "bg-[#eef1ee] text-[#0f1a13]"
                        }`}
                      >
                        Drop-off pin
                      </button>
                      <button
                        type="button"
                        onClick={locateMe}
                        className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#e8f3ec] text-[#1f5f34] text-[11px] font-bold cursor-pointer"
                      >
                        <Crosshair className="w-3 h-3" /> GPS
                      </button>
                    </div>

                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={mapSearch}
                        onChange={(e) => handleMapSearch(e.target.value)}
                        placeholder={`Search ${pinTarget === "pickup" ? "pickup" : "drop-off"} street or landmark...`}
                        className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#eef1ee] text-xs focus:outline-none focus:ring-2 focus:ring-[#2e7d46]"
                      />
                    </div>

                    {mapSuggestions.length > 0 && (
                      <div className="bg-white border border-[#e4e7e4] rounded-xl divide-y divide-[#e4e7e4] max-h-36 overflow-y-auto">
                        {mapSuggestions.map((s) => (
                          <button
                            key={s.place_id}
                            type="button"
                            onClick={() => pickMapSuggestion(s)}
                            className="w-full text-left px-3 py-2 text-[11px] hover:bg-[#e8f3ec] cursor-pointer"
                          >
                            {s.display_name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Overlapping Bottom Sheet: Send now */}
              <form
                onSubmit={handleCreateRequest}
                className="-mt-5 relative z-[460] bg-white rounded-t-[2rem] border-t border-[#e4e7e4] px-4 pt-4 pb-6 shadow-[0_-8px_30px_rgba(15,26,19,0.08)] space-y-3.5"
              >
                <div className="w-10 h-1 bg-[#e4e7e4] rounded-full mx-auto" />
                <div className="flex items-center justify-between">
                  <h1 className="text-lg font-extrabold">Send now</h1>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#e8f3ec] text-[#1f5f34]">
                    Goods only
                  </span>
                </div>

                <div className="space-y-2.5">
                  <input
                    type="text"
                    required
                    value={sendForm.pickupAddress}
                    onChange={(e) => setSendForm({ ...sendForm, pickupAddress: e.target.value })}
                    placeholder="Pickup address (market, shop, or old house)"
                    className="w-full px-3.5 py-3 rounded-2xl border border-[#e4e7e4] text-sm focus:outline-none focus:border-[#2e7d46]"
                  />
                  <input
                    type="text"
                    required
                    value={sendForm.dropoffAddress}
                    onChange={(e) => setSendForm({ ...sendForm, dropoffAddress: e.target.value })}
                    placeholder="Drop-off address (home or destination)"
                    className="w-full px-3.5 py-3 rounded-2xl border border-[#e4e7e4] text-sm focus:outline-none focus:border-[#2e7d46]"
                  />
                  <input
                    type="text"
                    required
                    value={sendForm.goodsDescription}
                    onChange={(e) =>
                      setSendForm({ ...sendForm, goodsDescription: e.target.value })
                    }
                    placeholder="What are you sending? (e.g. 2 cartons, bags)"
                    className="w-full px-3.5 py-3 rounded-2xl border border-[#e4e7e4] text-sm focus:outline-none focus:border-[#2e7d46]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="tel"
                    value={sendForm.recipientPhone}
                    onChange={(e) => setSendForm({ ...sendForm, recipientPhone: e.target.value })}
                    placeholder="Recipient phone (opt.)"
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-[#e4e7e4] text-xs focus:outline-none focus:border-[#2e7d46]"
                  />
                  <label className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl border border-dashed border-[#2e7d46]/60 bg-[#e8f3ec]/50 text-xs font-bold text-[#1f5f34] cursor-pointer">
                    <ImageIcon className="w-4 h-4" />
                    {sendForm.goodsPhoto ? "Photo added" : "Goods photo"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        readImageFile(e, (url) => setSendForm((f) => ({ ...f, goodsPhoto: url })))
                      }
                    />
                  </label>
                </div>

                {sendForm.goodsPhoto && (
                  <div className="relative">
                    <img
                      src={sendForm.goodsPhoto}
                      alt="Goods"
                      className="w-full h-28 object-cover rounded-2xl border border-[#e4e7e4]"
                    />
                    <button
                      type="button"
                      onClick={() => setSendForm((f) => ({ ...f, goodsPhoto: "" }))}
                      className="absolute top-2 right-2 px-2.5 py-1 rounded-full bg-black/70 text-white text-[10px] font-bold cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                )}

                {/* Vehicle tiles — NO prices on vehicles */}
                <div>
                  <label className="block text-xs font-bold mb-1.5">Choose vehicle</label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { id: "bike", label: "Bike" },
                      { id: "car", label: "Car" },
                      { id: "van", label: "Van" },
                    ].map((v) => {
                      const active = sendForm.vehicleType === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setSendForm({ ...sendForm, vehicleType: v.id })}
                          className={`min-h-[66px] rounded-2xl border-2 flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                            active
                              ? "border-[#2e7d46] bg-[#e8f3ec] text-[#1f5f34]"
                              : "border-[#e4e7e4] bg-white text-[#0f1a13]"
                          }`}
                        >
                          <VehicleIcon type={v.id} className="w-5 h-5" />
                          <span className="text-xs font-extrabold">{v.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Your price offer (₦)</label>
                  <input
                    type="number"
                    min={settings.minPrice}
                    step="100"
                    required
                    value={sendForm.price}
                    onChange={(e) => setSendForm({ ...sendForm, price: e.target.value })}
                    placeholder={`From ${settings.minPrice}`}
                    className="w-full px-3.5 py-3 rounded-2xl border border-[#e4e7e4] text-base font-extrabold focus:outline-none focus:border-[#2e7d46]"
                  />
                  <p className="mt-1 text-[11px] text-[#667085]">
                    Lowest price is {formatNaira(settings.minPrice)}. First verified rider to
                    accept gets the job.
                  </p>
                </div>

                <label className="flex items-start gap-2.5 bg-[#eef1ee] p-3 rounded-2xl text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sendForm.prohibitedAck}
                    onChange={(e) =>
                      setSendForm({ ...sendForm, prohibitedAck: e.target.checked })
                    }
                    className="mt-0.5 accent-[#2e7d46]"
                  />
                  <span>
                    Goods only (no passengers) and no prohibited items (
                    {settings.prohibitedGoods.slice(1, 3).join(", ")}).
                  </span>
                </label>

                <button
                  type="submit"
                  className="w-full py-4 rounded-2xl bg-[#2e7d46] hover:bg-[#1f5f34] active:scale-[0.99] text-white font-bold text-sm shadow-md transition cursor-pointer"
                >
                  Post request
                </button>
              </form>
            </div>
          )}

          {customerTab === "active" && (
            <div className="px-3 pt-safe space-y-3 mt-2">
              {!activeCustomerReq ? (
                <div className="bg-white rounded-[2rem] border border-[#e4e7e4] p-8 text-center space-y-3">
                  <Package className="w-10 h-10 text-[#2e7d46] mx-auto" />
                  <p className="text-sm font-bold">No active delivery</p>
                  <p className="text-xs text-[#667085]">
                    Post a goods request from the Send tab to get matched with a verified rider.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCustomerTab("send")}
                    className="px-5 py-3 rounded-2xl bg-[#2e7d46] text-white text-xs font-bold cursor-pointer"
                  >
                    Send goods now
                  </button>
                </div>
              ) : (
                <div className="bg-white rounded-[2rem] border border-[#e4e7e4] p-4 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-extrabold uppercase text-[#2e7d46]">
                        {activeCustomerReq.id} • {activeCustomerReq.vehicleType.toUpperCase()}
                      </span>
                      <h2 className="text-base font-extrabold">
                        {activeCustomerReq.goodsDescription}
                      </h2>
                    </div>
                    <span className="text-base font-black">
                      {formatNaira(activeCustomerReq.price)}
                    </span>
                  </div>

                  <RouteMap
                    pickupCoords={activeCustomerReq.pickupCoords}
                    dropoffCoords={activeCustomerReq.dropoffCoords}
                    riderCoords={
                      activeCustomerReq.assignedRiderId &&
                      currentRider?.online &&
                      currentRider?.shareLocation
                        ? currentRider.currentCoords
                        : null
                    }
                    className="h-44 w-full rounded-2xl border border-[#e4e7e4]"
                  />

                  <div className="bg-[#eef1ee] rounded-2xl p-3 text-xs space-y-1">
                    <p>
                      <strong>Pickup:</strong> {activeCustomerReq.pickupAddress}
                    </p>
                    <p>
                      <strong>Drop-off:</strong> {activeCustomerReq.dropoffAddress}
                    </p>
                    {activeCustomerReq.recipientPhone && (
                      <p>
                        <strong>Recipient phone:</strong> {activeCustomerReq.recipientPhone}
                      </p>
                    )}
                  </div>

                  {/* Timeline */}
                  <div className="space-y-1.5">
                    {activeCustomerReq.timeline.map((t, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between text-xs bg-[#eef1ee]/70 px-3 py-2 rounded-xl"
                      >
                        <span className="font-medium">{t.label}</span>
                        <span className="text-[11px] text-[#667085]">{t.at}</span>
                      </div>
                    ))}
                  </div>

                  {/* Open state: boost, inline price edit, vehicle fallback, counteroffers */}
                  {activeCustomerReq.status === "open" && (
                    <div className="border-t border-[#e4e7e4] pt-3 space-y-3">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            updateReq(activeCustomerReq.id, (r) => ({
                              ...r,
                              price: r.price + 500,
                              timeline: [
                                ...r.timeline,
                                {
                                  label: `Price boosted to ${formatNaira(r.price + 500)}`,
                                  at: new Date().toLocaleTimeString(),
                                },
                              ],
                            }))
                          }
                          className="px-3 py-2 rounded-xl bg-[#e8f3ec] text-[#1f5f34] text-xs font-bold cursor-pointer"
                        >
                          +₦500 Boost
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateReq(activeCustomerReq.id, { slowMatchFlag: true })
                          }
                          className="px-3 py-2 rounded-xl bg-[#eef1ee] text-xs font-semibold cursor-pointer"
                        >
                          Vehicle fallback
                        </button>
                      </div>

                      <div className="flex gap-2">
                        <input
                          type="number"
                          min={settings.minPrice}
                          step="100"
                          value={editPriceVal}
                          onChange={(e) => setEditPriceVal(e.target.value)}
                          placeholder={`New price (min ${settings.minPrice})`}
                          className="flex-1 px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const val = Number(editPriceVal);
                            if (!Number.isFinite(val) || val < settings.minPrice) return;
                            updateReq(activeCustomerReq.id, (r) => ({
                              ...r,
                              price: val,
                              timeline: [
                                ...r.timeline,
                                {
                                  label: `Price updated to ${formatNaira(val)}`,
                                  at: new Date().toLocaleTimeString(),
                                },
                              ],
                            }));
                            setEditPriceVal("");
                          }}
                          className="px-3.5 py-2 rounded-xl bg-[#0f1a13] text-white text-xs font-bold cursor-pointer"
                        >
                          Update
                        </button>
                      </div>

                      {(activeCustomerReq.slowMatchFlag ||
                        nowTick - activeCustomerReq.createdAt > 5 * 60 * 1000) && (
                        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 space-y-2">
                          <p className="text-xs font-bold text-amber-900">
                            Switch vehicle to match faster:
                          </p>
                          <div className="flex gap-2">
                            {["bike", "car", "van"]
                              .filter((v) => v !== activeCustomerReq.vehicleType)
                              .map((v) => (
                                <button
                                  key={v}
                                  type="button"
                                  onClick={() =>
                                    updateReq(activeCustomerReq.id, (r) => ({
                                      ...r,
                                      vehicleType: v,
                                      slowMatchFlag: false,
                                      timeline: [
                                        ...r.timeline,
                                        {
                                          label: `Switched to ${v.toUpperCase()}`,
                                          at: new Date().toLocaleTimeString(),
                                        },
                                      ],
                                    }))
                                  }
                                  className="px-3 py-1.5 rounded-xl bg-amber-900 text-white text-xs font-bold capitalize cursor-pointer"
                                >
                                  Switch to {v}
                                </button>
                              ))}
                          </div>
                        </div>
                      )}

                      <div className="space-y-1.5">
                        <p className="text-xs font-bold">Counteroffers (price only)</p>
                        {offers.filter((o) => o.requestId === activeCustomerReq.id).length ===
                        0 ? (
                          <p className="text-xs text-[#667085]">No counteroffers yet.</p>
                        ) : (
                          offers
                            .filter((o) => o.requestId === activeCustomerReq.id)
                            .map((off) => (
                              <div
                                key={off.id}
                                className="flex items-center justify-between bg-[#eef1ee] px-3 py-2 rounded-xl text-xs"
                              >
                                <span className="font-bold">
                                  {formatNaira(off.amount)} ({off.status})
                                </span>
                                {off.status === "pending" && (
                                  <div className="flex gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        updateReq(activeCustomerReq.id, (r) => ({
                                          ...r,
                                          status: "assigned",
                                          price: off.amount,
                                          assignedRiderId: off.riderId,
                                          timeline: [
                                            ...r.timeline,
                                            {
                                              label: `Accepted counter ${formatNaira(off.amount)}`,
                                              at: new Date().toLocaleTimeString(),
                                            },
                                          ],
                                        }));
                                        setOffers((prev) =>
                                          prev.map((o) =>
                                            o.requestId === activeCustomerReq.id
                                              ? {
                                                  ...o,
                                                  status:
                                                    o.id === off.id ? "accepted" : "taken_by_other",
                                                }
                                              : o
                                          )
                                        );
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-[#2e7d46] text-white font-bold cursor-pointer"
                                    >
                                      Accept
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setOffers((prev) =>
                                          prev.map((o) =>
                                            o.id === off.id ? { ...o, status: "declined" } : o
                                          )
                                        )
                                      }
                                      className="px-2.5 py-1 rounded-lg bg-white border border-[#e4e7e4] font-semibold cursor-pointer"
                                    >
                                      Decline
                                    </button>
                                  </div>
                                )}
                              </div>
                            ))
                        )}
                      </div>
                    </div>
                  )}

                  {/* Assigned Rider & Delivery Code */}
                  {activeCustomerReq.assignedRiderId && (
                    <div className="border-t border-[#e4e7e4] pt-3 space-y-2.5">
                      <div className="bg-[#e8f3ec] p-3 rounded-2xl flex items-center justify-between">
                        <div>
                          <p className="text-xs font-extrabold text-[#1f5f34]">
                            Verified Rider Assigned
                          </p>
                          <p className="text-[11px] text-[#0f1a13]">
                            {activeCustomerReq.vehicleType.toUpperCase()} • ID & Selfie checked
                          </p>
                        </div>
                        <span className="px-3 py-1.5 rounded-xl bg-white text-xs font-mono font-black text-[#1f5f34]">
                          Code: {activeCustomerReq.deliveryCode}
                        </span>
                      </div>

                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          placeholder="Message rider..."
                          className="flex-1 px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!chatInput.trim()) return;
                            updateReq(activeCustomerReq.id, (r) => ({
                              ...r,
                              messages: [
                                ...r.messages,
                                { sender: "Customer", text: chatInput.trim() },
                              ],
                            }));
                            setChatInput("");
                          }}
                          className="px-3.5 py-2 rounded-xl bg-[#2e7d46] text-white text-xs font-bold cursor-pointer"
                        >
                          Send
                        </button>
                      </div>
                      {activeCustomerReq.messages.map((m, idx) => (
                        <div key={idx} className="text-xs bg-[#eef1ee] px-3 py-1.5 rounded-xl">
                          <strong>{m.sender}:</strong> {m.text}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Post-pickup Payment */}
                  {activeCustomerReq.status === "picked_up_awaiting_payment" && (
                    <div className="border-t border-[#e4e7e4] pt-3 space-y-2">
                      <p className="text-xs font-extrabold">
                        Goods picked up — Pay {formatNaira(activeCustomerReq.price)}
                      </p>
                      <p className="text-[11px] text-[#667085]">
                        Funds are held until delivery is confirmed. No extra fees added.
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {["Card", "Bank transfer"].map((method) => (
                          <button
                            key={method}
                            type="button"
                            onClick={() =>
                              updateReq(activeCustomerReq.id, (r) => ({
                                ...r,
                                status: "in_transit",
                                paymentStatus: "held",
                                timeline: [
                                  ...r.timeline,
                                  {
                                    label: `Paid via ${method} • In transit`,
                                    at: new Date().toLocaleTimeString(),
                                  },
                                ],
                              }))
                            }
                            className="py-3 rounded-xl bg-[#2e7d46] text-white text-xs font-bold cursor-pointer"
                          >
                            Pay by {method}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Confirm delivery */}
                  {activeCustomerReq.status === "delivered_awaiting_confirmation" && (
                    <div className="border-t border-[#e4e7e4] pt-3 space-y-2.5">
                      <p className="text-xs font-extrabold">Did your goods arrive safely?</p>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setRatingVal(s)}
                            className={`p-1 cursor-pointer ${
                              ratingVal >= s ? "text-amber-500" : "text-gray-300"
                            }`}
                          >
                            <Star className="w-5 h-5 fill-current" />
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (activeCustomerReq.disputed) return;
                          const comm = Math.round(
                            (activeCustomerReq.price * activeCustomerReq.commissionRateSnapshot) /
                              100
                          );
                          const net = activeCustomerReq.price - comm;
                          updateReq(activeCustomerReq.id, (r) => ({
                            ...r,
                            status: "completed",
                            paymentStatus: "released",
                            rating: ratingVal,
                            timeline: [
                              ...r.timeline,
                              {
                                label: "Delivery confirmed • Payment released",
                                at: new Date().toLocaleTimeString(),
                              },
                            ],
                          }));
                          setRiders((prev) =>
                            prev.map((rd) =>
                              rd.id === activeCustomerReq.assignedRiderId
                                ? {
                                    ...rd,
                                    completedCount: rd.completedCount + 1,
                                    netEarnings: rd.netEarnings + net,
                                  }
                                : rd
                            )
                          );
                        }}
                        className="w-full py-3 rounded-xl bg-[#2e7d46] text-white text-xs font-bold cursor-pointer"
                      >
                        Confirm delivery & release payment
                      </button>
                    </div>
                  )}

                  {/* Report a problem & Cancel */}
                  <div className="border-t border-[#e4e7e4] pt-3 space-y-2">
                    <textarea
                      rows={2}
                      value={disputeMsg}
                      onChange={(e) => setDisputeMsg(e.target.value)}
                      placeholder="Report a problem (freezes payment for Admin review)..."
                      className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <label className="px-3 py-1.5 rounded-xl bg-[#eef1ee] text-xs font-semibold cursor-pointer">
                        Photos ({disputeFiles.length}/4)
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={(e) => readMultiImages(e, 4)}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          if (!disputeMsg.trim()) return;
                          setDisputes((prev) => [
                            {
                              id: `DSP-${Date.now()}`,
                              requestId: activeCustomerReq.id,
                              reporterRole: "customer",
                              account: disputeMsg.trim(),
                              photos: disputeFiles,
                              status: "open",
                            },
                            ...prev,
                          ]);
                          updateReq(activeCustomerReq.id, { disputed: true });
                          setDisputeMsg("");
                          setDisputeFiles([]);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-[#c0392b] text-white text-xs font-bold cursor-pointer"
                      >
                        Report problem
                      </button>
                    </div>

                    {["open", "assigned"].includes(activeCustomerReq.status) && (
                      <button
                        type="button"
                        onClick={() =>
                          updateReq(activeCustomerReq.id, {
                            status: "cancelled",
                          })
                        }
                        className="w-full py-2.5 rounded-xl border border-[#e4e7e4] text-xs font-bold text-[#c0392b] cursor-pointer"
                      >
                        Cancel request
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {customerTab === "history" && (
            <div className="px-3 pt-safe space-y-2.5 mt-2">
              {requests.length === 0 ? (
                <div className="bg-white rounded-[2rem] border border-[#e4e7e4] p-8 text-center text-xs text-[#667085]">
                  Your completed and past deliveries will appear here.
                </div>
              ) : (
                requests.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-3xl border border-[#e4e7e4] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold">{item.id}</span>
                      <span className="font-bold uppercase text-[#2e7d46]">{item.status}</span>
                    </div>
                    <p className="text-sm font-bold">{item.goodsDescription}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-extrabold">{formatNaira(item.price)}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setSendForm({
                            pickupAddress: item.pickupAddress,
                            pickupCoords: item.pickupCoords,
                            dropoffAddress: item.dropoffAddress,
                            dropoffCoords: item.dropoffCoords,
                            goodsDescription: item.goodsDescription,
                            recipientPhone: item.recipientPhone || "",
                            goodsPhoto: item.goodsPhoto || "",
                            vehicleType: item.vehicleType,
                            price: String(item.price),
                            prohibitedAck: false,
                          });
                          setCustomerTab("send");
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#e8f3ec] text-[#1f5f34] text-xs font-bold cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Send again
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {customerTab === "profile" && (
            <div className="px-3 pt-safe mt-2">
              <div className="bg-white rounded-[2rem] border border-[#e4e7e4] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-extrabold">{currentUser?.name || "Customer"}</h2>
                    <p className="text-xs text-[#667085]">{currentUser?.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStage("auth")}
                    className="px-3 py-1.5 rounded-xl bg-[#eef1ee] text-xs font-bold cursor-pointer"
                  >
                    Log out
                  </button>
                </div>

                <div className="space-y-2 border-t border-[#e4e7e4] pt-3">
                  <p className="text-xs font-extrabold">Saved addresses</p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={addrDraft.label}
                      onChange={(e) => setAddrDraft({ ...addrDraft, label: e.target.value })}
                      placeholder="Label"
                      className="w-24 px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                    />
                    <input
                      type="text"
                      value={addrDraft.address}
                      onChange={(e) => setAddrDraft({ ...addrDraft, address: e.target.value })}
                      placeholder="Address"
                      className="flex-1 px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!addrDraft.label.trim() || !addrDraft.address.trim()) return;
                        setSavedAddresses((prev) => [...prev, addrDraft]);
                        setAddrDraft({ label: "", address: "" });
                      }}
                      className="px-3 py-2 rounded-xl bg-[#2e7d46] text-white text-xs font-bold cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                  {savedAddresses.map((sa, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between bg-[#eef1ee] px-3 py-2 rounded-xl text-xs"
                    >
                      <span>
                        <strong>{sa.label}:</strong> {sa.address}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSendForm((f) => ({ ...f, pickupAddress: sa.address }));
                          setCustomerTab("send");
                        }}
                        className="text-[#1f5f34] font-bold cursor-pointer"
                      >
                        Use
                      </button>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 border-t border-[#e4e7e4] pt-3">
                  <p className="text-xs font-extrabold">Change password</p>
                  <input
                    type="password"
                    value={pwDraft.current}
                    onChange={(e) => setPwDraft({ ...pwDraft, current: e.target.value })}
                    placeholder="Current password"
                    className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                  />
                  <input
                    type="password"
                    value={pwDraft.next}
                    onChange={(e) => setPwDraft({ ...pwDraft, next: e.target.value })}
                    placeholder="New password"
                    className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPwDraft({ current: "", next: "", status: "Password updated." })
                    }
                    className="px-4 py-2 rounded-xl bg-[#0f1a13] text-white text-xs font-bold cursor-pointer"
                  >
                    Save password
                  </button>
                  {pwDraft.status && (
                    <p className="text-xs text-[#2e7d46] font-semibold">{pwDraft.status}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Customer Fixed Bottom Navigation */}
          <nav className="fixed bottom-0 inset-x-0 flex justify-center z-50 pointer-events-none">
            <div className="w-full max-w-[460px] bg-white/95 backdrop-blur-md border-t border-[#e4e7e4] px-2 pt-2 pb-safe flex items-center justify-around pointer-events-auto">
              {[
                { id: "send", label: "Send", icon: Package },
                { id: "active", label: "Active", icon: Route },
                { id: "history", label: "History", icon: History },
                { id: "profile", label: "Profile", icon: User },
              ].map((t) => {
                const Icon = t.icon;
                const active = customerTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCustomerTab(t.id)}
                    className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer ${
                      active ? "text-[#2e7d46]" : "text-[#667085]"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      )}

      {/* ==================== RIDER APP (ONLY IF ADMIN APPROVED) ==================== */}
      {roleType === "rider" && currentRider && (
        <div className="w-full max-w-[460px] flex-1 flex flex-col px-3 pt-safe pb-24 space-y-3 mt-2">
          <div className="bg-white rounded-[2rem] border border-[#e4e7e4] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-extrabold uppercase text-[#2e7d46]">
                  Verified Rider • {currentRider.vehicleType.toUpperCase()}
                </span>
                <h2 className="text-base font-extrabold">{currentRider.fullName}</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSoundOn((s) => !s)}
                  className="p-2 rounded-xl bg-[#eef1ee] cursor-pointer"
                >
                  {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setRiders((prev) =>
                      prev.map((r) =>
                        r.id === currentRider.id ? { ...r, online: !r.online } : r
                      )
                    )
                  }
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                    currentRider.online
                      ? "bg-[#2e7d46] text-white"
                      : "bg-[#eef1ee] text-[#667085]"
                  }`}
                >
                  {currentRider.online ? "Online" : "Offline"}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-[#e8f3ec] rounded-2xl p-2.5">
                <p className="text-[10px] text-[#1f5f34] font-semibold">Net earnings</p>
                <p className="text-sm font-black text-[#1f5f34]">
                  {formatNaira(currentRider.netEarnings)}
                </p>
              </div>
              <div className="bg-[#eef1ee] rounded-2xl p-2.5">
                <p className="text-[10px] text-[#667085] font-semibold">Completed</p>
                <p className="text-sm font-black">{currentRider.completedCount}</p>
              </div>
              <div className="bg-[#eef1ee] rounded-2xl p-2.5">
                <p className="text-[10px] text-[#667085] font-semibold">Rating</p>
                <p className="text-sm font-black">★ {currentRider.rating}</p>
              </div>
            </div>
            <p className="text-[11px] text-[#667085]">
              Net earnings shown after THEGO service fee deduction.
            </p>
          </div>

          {raceAlert && (
            <div className="bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold px-4 py-3 rounded-2xl flex items-center justify-between">
              <span>{raceAlert}</span>
              <button
                type="button"
                onClick={() => setRaceAlert("")}
                className="underline cursor-pointer"
              >
                OK
              </button>
            </div>
          )}

          {riderTab === "requests" && (
            <div className="space-y-2.5">
              {openJobsForRider.length === 0 ? (
                <div className="bg-white rounded-[2rem] border border-[#e4e7e4] p-8 text-center text-xs text-[#667085]">
                  No open {currentRider.vehicleType.toUpperCase()} requests right now.
                </div>
              ) : (
                openJobsForRider.map((req) => (
                  <div
                    key={req.id}
                    className="bg-white rounded-[2rem] border border-[#e4e7e4] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold uppercase text-[#2e7d46]">
                        {req.id} • {req.vehicleType.toUpperCase()}
                      </span>
                      <span className="text-base font-black">{formatNaira(req.price)}</span>
                    </div>
                    <p className="text-sm font-bold">{req.goodsDescription}</p>
                    <div className="text-xs text-[#667085] space-y-0.5">
                      <p>Pickup: {req.pickupAddress}</p>
                      <p>Drop-off: {req.dropoffAddress}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAcceptJob(req.id)}
                      className="w-full py-3.5 rounded-2xl bg-[#2e7d46] text-white text-xs font-extrabold cursor-pointer"
                    >
                      Accept at {formatNaira(req.price)}
                    </button>
                    <div className="flex gap-1.5">
                      {[500, 1000].map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => handleSendCounter(req.id, chip)}
                          className="px-3 py-2 rounded-xl bg-[#e8f3ec] text-[#1f5f34] text-xs font-bold cursor-pointer"
                        >
                          +₦{chip}
                        </button>
                      ))}
                      <input
                        type="number"
                        min={settings.minPrice}
                        step="100"
                        value={counterDrafts[req.id] || ""}
                        onChange={(e) =>
                          setCounterDrafts((p) => ({ ...p, [req.id]: e.target.value }))
                        }
                        placeholder="Custom ₦"
                        className="flex-1 px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleSendCounter(req.id, null)}
                        className="px-3.5 py-2 rounded-xl bg-[#0f1a13] text-white text-xs font-bold cursor-pointer"
                      >
                        Counter
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {riderTab === "job" && (
            <div>
              {!activeRiderReq ? (
                <div className="bg-white rounded-[2rem] border border-[#e4e7e4] p-8 text-center text-xs text-[#667085]">
                  No active job right now.
                </div>
              ) : (
                <div className="bg-white rounded-[2rem] border border-[#e4e7e4] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#2e7d46]">
                      {activeRiderReq.id} • {activeRiderReq.status}
                    </span>
                    <span className="text-sm font-black">
                      Net:{" "}
                      {formatNaira(
                        activeRiderReq.price -
                          Math.round(
                            (activeRiderReq.price * activeRiderReq.commissionRateSnapshot) / 100
                          )
                      )}
                    </span>
                  </div>

                  <RouteMap
                    pickupCoords={activeRiderReq.pickupCoords}
                    dropoffCoords={activeRiderReq.dropoffCoords}
                    riderCoords={currentRider.shareLocation ? currentRider.currentCoords : null}
                    className="h-44 w-full rounded-2xl border border-[#e4e7e4]"
                  />

                  <div className="bg-[#eef1ee] p-3 rounded-2xl text-xs space-y-1">
                    <p>
                      <strong>Pickup:</strong> {activeRiderReq.pickupAddress}
                    </p>
                    <p>
                      <strong>Drop-off:</strong> {activeRiderReq.dropoffAddress}
                    </p>
                    {activeRiderReq.recipientPhone && (
                      <div className="flex items-center justify-between pt-1">
                        <span>
                          <strong>Recipient:</strong> {activeRiderReq.recipientPhone}
                        </span>
                        <a
                          href={`tel:${activeRiderReq.recipientPhone}`}
                          className="px-2.5 py-1 rounded-lg bg-[#2e7d46] text-white font-bold"
                        >
                          Call
                        </a>
                      </div>
                    )}
                  </div>

                  {activeRiderReq.status === "assigned" && (
                    <div className="space-y-2">
                      <label className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-dashed border-[#2e7d46] bg-[#e8f3ec]/50 text-xs font-bold text-[#1f5f34] cursor-pointer">
                        <ImageIcon className="w-4 h-4" />
                        {pickupPhoto ? "Pickup photo attached" : "Attach pickup photo (required)"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => readImageFile(e, (url) => setPickupPhoto(url))}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          if (!pickupPhoto) {
                            alert("Attach a pickup photo first.");
                            return;
                          }
                          updateReq(activeRiderReq.id, (r) => ({
                            ...r,
                            status: "picked_up_awaiting_payment",
                            pickupPhoto,
                            timeline: [
                              ...r.timeline,
                              {
                                label: "Goods picked up • Awaiting payment",
                                at: new Date().toLocaleTimeString(),
                              },
                            ],
                          }));
                          setPickupPhoto("");
                        }}
                        className="w-full py-3 rounded-xl bg-[#2e7d46] text-white text-xs font-bold cursor-pointer"
                      >
                        Mark goods as picked up
                      </button>
                    </div>
                  )}

                  {activeRiderReq.status === "in_transit" && (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={codeInput}
                        onChange={(e) => setCodeInput(e.target.value)}
                        placeholder="Enter 4-digit customer delivery code"
                        className="w-full px-3 py-2.5 rounded-xl border border-[#e4e7e4] text-sm font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (codeInput.trim() !== activeRiderReq.deliveryCode) {
                            alert("Invalid delivery code.");
                            return;
                          }
                          updateReq(activeRiderReq.id, (r) => ({
                            ...r,
                            status: "delivered_awaiting_confirmation",
                            timeline: [
                              ...r.timeline,
                              {
                                label: "Delivered with code • Awaiting confirmation",
                                at: new Date().toLocaleTimeString(),
                              },
                            ],
                          }));
                          setCodeInput("");
                        }}
                        className="w-full py-3 rounded-xl bg-[#2e7d46] text-white text-xs font-bold cursor-pointer"
                      >
                        Mark as delivered
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {riderTab === "history" && (
            <div className="space-y-2">
              {requests
                .filter((r) => r.assignedRiderId === currentRider.id)
                .map((r) => (
                  <div
                    key={r.id}
                    className="bg-white rounded-2xl border border-[#e4e7e4] p-3.5 flex items-center justify-between text-xs"
                  >
                    <span className="font-bold">
                      {r.id} • {r.status}
                    </span>
                    <span className="font-extrabold text-[#1f5f34]">
                      {formatNaira(
                        r.price - Math.round((r.price * r.commissionRateSnapshot) / 100)
                      )}
                    </span>
                  </div>
                ))}
            </div>
          )}

          {riderTab === "profile" && (
            <div className="bg-white rounded-[2rem] border border-[#e4e7e4] p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <p className="text-sm font-extrabold">Rider profile</p>
                <button
                  type="button"
                  onClick={() => setStage("auth")}
                  className="px-3 py-1.5 rounded-xl bg-[#eef1ee] font-bold cursor-pointer"
                >
                  Log out
                </button>
              </div>
              <div className="bg-[#eef1ee] p-3 rounded-2xl space-y-1">
                <p>
                  <strong>Bank:</strong> {currentRider.bankName} • {currentRider.accountNumber}
                </p>
                <p>
                  <strong>Account name:</strong> {currentRider.accountName}
                </p>
              </div>
              <p className="font-bold pt-1">Update bank account (re-auth required)</p>
              <input
                type="text"
                value={bankUpdate.bankName}
                onChange={(e) => setBankUpdate({ ...bankUpdate, bankName: e.target.value })}
                placeholder="Bank name"
                className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4]"
              />
              <input
                type="text"
                value={bankUpdate.accountNumber}
                onChange={(e) => setBankUpdate({ ...bankUpdate, accountNumber: e.target.value })}
                placeholder="Account number"
                className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4]"
              />
              <input
                type="password"
                value={bankUpdate.password}
                onChange={(e) => setBankUpdate({ ...bankUpdate, password: e.target.value })}
                placeholder="Confirm password"
                className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!bankUpdate.password.trim() || !bankUpdate.accountNumber.trim()) return;
                  setRiders((prev) =>
                    prev.map((r) =>
                      r.id === currentRider.id
                        ? {
                            ...r,
                            bankName: bankUpdate.bankName || r.bankName,
                            accountNumber: bankUpdate.accountNumber,
                          }
                        : r
                    )
                  );
                  setBankUpdate({
                    bankName: "",
                    accountNumber: "",
                    accountName: "",
                    password: "",
                    msg: "Bank details updated.",
                  });
                }}
                className="w-full py-2.5 rounded-xl bg-[#2e7d46] text-white font-bold cursor-pointer"
              >
                Save bank details
              </button>
              {bankUpdate.msg && <p className="text-[#2e7d46] font-semibold">{bankUpdate.msg}</p>}
            </div>
          )}

          {/* Rider Bottom Nav */}
          <nav className="fixed bottom-0 inset-x-0 flex justify-center z-50 pointer-events-none">
            <div className="w-full max-w-[460px] bg-white/95 backdrop-blur-md border-t border-[#e4e7e4] px-2 pt-2 pb-safe flex items-center justify-around pointer-events-auto">
              {[
                { id: "requests", label: "Requests", icon: Package },
                { id: "job", label: "Current job", icon: Route },
                { id: "history", label: "History", icon: History },
                { id: "profile", label: "Profile", icon: User },
              ].map((t) => {
                const Icon = t.icon;
                const active = riderTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setRiderTab(t.id)}
                    className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer ${
                      active ? "text-[#2e7d46]" : "text-[#667085]"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      )}

      {/* ==================== ADMIN PORTAL ==================== */}
      {roleType === "admin" && (
        <div className="w-full max-w-[460px] flex-1 px-3 pt-safe pb-10 space-y-3 mt-2">
          <div className="bg-white rounded-[2rem] border border-[#e4e7e4] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-base font-extrabold">THEGO Admin</h1>
                <p className="text-[11px] text-[#667085]">
                  Commission rate: {settings.commissionRate}% (new jobs only)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStage("auth")}
                className="px-3 py-1.5 rounded-xl bg-[#eef1ee] text-xs font-bold cursor-pointer"
              >
                Log out
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="bg-[#eef1ee] p-3 rounded-2xl">
                <p className="text-[11px] text-[#667085]">Commission earned</p>
                <p className="text-sm font-black">{formatNaira(totalCommissionEarned)}</p>
              </div>
              <div className="bg-[#eef1ee] p-3 rounded-2xl">
                <p className="text-[11px] text-[#667085]">Commission on active</p>
                <p className="text-sm font-black">{formatNaira(activeCommission)}</p>
              </div>
            </div>

            <div className="flex gap-1.5 overflow-x-auto">
              {[
                { id: "riders", label: `Riders (${riders.length})` },
                { id: "deliveries", label: `Deliveries (${requests.length})` },
                { id: "disputes", label: `Disputes (${disputes.length})` },
                { id: "settings", label: "Settings" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAdminTab(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
                    adminTab === tab.id
                      ? "bg-[#2e7d46] text-white"
                      : "bg-[#eef1ee] text-[#667085]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {adminTab === "riders" && (
            <div className="space-y-2.5">
              {riders.length === 0 ? (
                <div className="bg-white rounded-[2rem] border border-[#e4e7e4] p-6 text-center text-xs text-[#667085]">
                  No rider applications submitted yet.
                </div>
              ) : (
                riders.map((r) => (
                  <div
                    key={r.id}
                    className="bg-white rounded-[2rem] border border-[#e4e7e4] p-4 space-y-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-extrabold text-sm">{r.fullName}</p>
                        <p className="text-[#667085]">
                          {r.vehicleType.toUpperCase()} • {r.plateNumber || "No plate"} • Status:{" "}
                          <strong className="uppercase text-[#0f1a13]">
                            {r.verificationStatus}
                          </strong>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setInspectRider(r)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#eef1ee] font-bold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> Inspect
                      </button>
                    </div>

                    <div className="bg-[#eef1ee] p-2.5 rounded-xl">
                      <p>
                        <strong>Bank:</strong> {r.bankName || "—"} • {r.accountNumber || "—"}
                      </p>
                      <p>
                        <strong>Account Name:</strong> {r.accountName || "—"}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleAdminApproveRider(r.id)}
                        className="flex-1 py-2.5 rounded-xl bg-[#2e7d46] text-white font-bold cursor-pointer"
                      >
                        Approve Rider
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAdminRejectRider(r.id)}
                        className="flex-1 py-2.5 rounded-xl bg-[#c0392b] text-white font-bold cursor-pointer"
                      >
                        Reject / Suspend
                      </button>
                    </div>
                  </div>
                ))
              )}

              {inspectRider && (
                <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
                  <div className="bg-white w-full max-w-[420px] rounded-[2rem] p-5 space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-extrabold">
                        KYC Documents • {inspectRider.fullName}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setInspectRider(null)}
                        className="p-1.5 rounded-full bg-[#eef1ee] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="font-bold mb-1">Government ID</p>
                        {inspectRider.idPhoto ? (
                          <img
                            src={inspectRider.idPhoto}
                            alt="ID"
                            className="w-full h-32 object-cover rounded-xl border"
                          />
                        ) : (
                          <div className="h-32 bg-[#eef1ee] rounded-xl flex items-center justify-center">
                            Missing
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="font-bold mb-1">Selfie</p>
                        {inspectRider.selfiePhoto ? (
                          <img
                            src={inspectRider.selfiePhoto}
                            alt="Selfie"
                            className="w-full h-32 object-cover rounded-xl border"
                          />
                        ) : (
                          <div className="h-32 bg-[#eef1ee] rounded-xl flex items-center justify-center">
                            Missing
                          </div>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        handleAdminApproveRider(inspectRider.id);
                        setInspectRider(null);
                      }}
                      className="w-full py-3 rounded-xl bg-[#2e7d46] text-white font-bold cursor-pointer"
                    >
                      Verify & Approve Rider
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {adminTab === "deliveries" && (
            <div className="space-y-2">
              {requests.length === 0 ? (
                <div className="bg-white rounded-[2rem] border border-[#e4e7e4] p-6 text-center text-xs text-[#667085]">
                  No deliveries created yet.
                </div>
              ) : (
                requests.map((r) => (
                  <div
                    key={r.id}
                    className="bg-white rounded-2xl border border-[#e4e7e4] p-3.5 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-extrabold">
                        {r.id} • {r.status}
                      </p>
                      <p className="text-[#667085]">{r.goodsDescription}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-extrabold">{formatNaira(r.price)}</p>
                      <p className="text-[#1f5f34] font-semibold">
                        Fee:{" "}
                        {formatNaira(Math.round((r.price * r.commissionRateSnapshot) / 100))}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {adminTab === "disputes" && (
            <div className="space-y-2.5">
              {disputes.length === 0 ? (
                <div className="bg-white rounded-[2rem] border border-[#e4e7e4] p-6 text-center text-xs text-[#667085]">
                  No open disputes.
                </div>
              ) : (
                disputes.map((d) => (
                  <div
                    key={d.id}
                    className="bg-white rounded-[2rem] border border-[#e4e7e4] p-4 space-y-2 text-xs"
                  >
                    <p className="font-extrabold">
                      {d.id} • {d.requestId} ({d.reporterRole})
                    </p>
                    <p>{d.account}</p>
                    {d.status === "open" && (
                      <>
                        <input
                          type="text"
                          value={adminDisputeReason[d.id] || ""}
                          onChange={(e) =>
                            setAdminDisputeReason((p) => ({ ...p, [d.id]: e.target.value }))
                          }
                          placeholder="Reason for decision (required)..."
                          className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4]"
                        />
                        <div className="grid grid-cols-3 gap-1.5">
                          {[
                            { id: "pay_rider", label: "Pay rider" },
                            { id: "refund_customer", label: "Refund" },
                            { id: "split_50_50", label: "50 / 50" },
                          ].map((btn) => (
                            <button
                              key={btn.id}
                              type="button"
                              onClick={() => {
                                if (!(adminDisputeReason[d.id] || "").trim()) {
                                  alert("Record a reason first.");
                                  return;
                                }
                                setDisputes((prev) =>
                                  prev.map((item) =>
                                    item.id === d.id
                                      ? {
                                          ...item,
                                          status: "resolved",
                                          outcome: btn.id,
                                          reason: adminDisputeReason[d.id],
                                        }
                                      : item
                                  )
                                );
                                updateReq(d.requestId, {
                                  disputed: false,
                                  status:
                                    btn.id === "refund_customer" ? "refunded" : "completed",
                                });
                              }}
                              className="py-2 rounded-xl bg-[#2e7d46] text-white font-bold cursor-pointer"
                            >
                              {btn.label}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {adminTab === "settings" && (
            <div className="bg-white rounded-[2rem] border border-[#e4e7e4] p-4 space-y-3 text-xs">
              <p className="font-extrabold">Platform settings</p>
              <div>
                <label className="block font-bold mb-1">Commission rate (%)</label>
                <input
                  type="number"
                  value={settings.commissionRate}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, commissionRate: Number(e.target.value || 0) }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4]"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Minimum price (₦)</label>
                <input
                  type="number"
                  step="100"
                  value={settings.minPrice}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, minPrice: Number(e.target.value || 2500) }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4]"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
