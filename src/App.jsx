import React, { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import {
  ArrowLeft,
  BadgeCheck,
  Bell,
  Bike,
  Camera,
  Car,
  CheckCircle2,
  Crosshair,
  Eye,
  FileCheck2,
  History,
  Image as ImageIcon,
  LogOut,
  MapPin,
  Package,
  Phone,
  RotateCcw,
  Route,
  Search,
  Settings,
  ShieldCheck,
  Star,
  Truck,
  User,
  UserPlus,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from "lucide-react";
import { supabase } from "./supabase";

const VASI_LOGO_URL = ""; // Paste your VASI logo URL here later

const INITIAL_SETTINGS = {
  minPrice: 2500,
  commissionRate: 15,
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

/* Compress images so mobile Safari / Supabase never fail with "TypeError: Load failed" */
function compressImageFile(e, callback, maxWidth = 800, quality = 0.65) {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, maxWidth / img.width);
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const compressed = canvas.toDataURL("image/jpeg", quality);
      callback(compressed);
    };
    img.onerror = () => callback("");
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function VehicleIcon({ type, className = "w-5 h-5" }) {
  if (type === "car") return <Car className={className} />;
  if (type === "van") return <Truck className={className} />;
  return <Bike className={className} />;
}

/* ==================== PITCH-BLACK SPLASH SCREEN ==================== */
function BlackSplashScreen({ onFinish }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish();
    }, 4200);
    return () => clearTimeout(timer);
  }, []);

  const base = import.meta.env.BASE_URL || "/";

  return (
    <div className="min-h-[100dvh] w-full bg-[#000000] text-white flex flex-col items-center justify-center overflow-hidden relative select-none">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,197,94,0.12),transparent_65%)]" />
      <div className="relative w-full h-64 flex items-center justify-center">
        <img
          src={`${base}splash-bike.png`}
          alt="THEGO Bike"
          className="animate-drive-bike absolute w-72 sm:w-80 h-auto object-contain pointer-events-none mix-blend-screen drop-shadow-[0_0_24px_rgba(34,197,94,0.55)]"
        />
        <img
          src={`${base}splash-van.png`}
          alt="THEGO Van"
          className="animate-drive-van-two absolute w-80 sm:w-96 h-auto object-contain pointer-events-none mix-blend-screen drop-shadow-[0_0_28px_rgba(34,197,94,0.55)]"
        />
        <div className="animate-logo-auto-two flex flex-col items-center text-center z-10 px-4">
          <div className="text-6xl font-black italic tracking-tighter leading-none">
            <span className="text-white">THE</span>
            <span className="text-[#2e7d46]">GO</span>
          </div>
          <p className="mt-2.5 text-sm font-medium tracking-wide text-emerald-100/80">
            From Arrival to Doorstep
          </p>
        </div>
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
    const center = pickupCoords?.lat ? [pickupCoords.lat, pickupCoords.lng] : [6.5244, 3.3792];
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

    if (pickupCoords?.lat && pickupCoords?.lng) {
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

    if (dropoffCoords?.lat && dropoffCoords?.lng) {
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

    if (riderCoords?.lat && riderCoords?.lng) {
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

    if (pickupCoords?.lat && dropoffCoords?.lat) {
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

/* ==================== FULLSCREEN IMAGE LIGHTBOX ==================== */
function FullscreenImageModal({ src, title, onClose }) {
  if (!src) return null;
  return (
    <div
      className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="w-full max-w-[460px] flex items-center justify-between text-white mb-3">
        <span className="text-sm font-bold">{title || "Document preview"}</span>
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-full bg-white/15 hover:bg-white/25 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      <img
        src={src}
        alt={title || "Preview"}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[82dvh] max-w-full object-contain rounded-2xl border border-white/20"
      />
    </div>
  );
}

/* ==================== MAIN APP ==================== */
export default function App() {
  const [stage, setStage] = useState("splash"); // splash | auth | rider_kyc | rider_pending | app
  const [authMode, setAuthMode] = useState("signup");
  const [selectedSignupRole, setSelectedSignupRole] = useState("customer");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  const [authInputs, setAuthInputs] = useState({
    name: "",
    phone: "",
    email: "",
    password: "",
  });

  const [settings, setSettings] = useState(INITIAL_SETTINGS);
  const [profiles, setProfiles] = useState([]);
  const [riders, setRiders] = useState([]);
  const [requests, setRequests] = useState([]);
  const [offers, setOffers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [disputes, setDisputes] = useState([]);

  const [kycForm, setKycForm] = useState({
    vehicleType: "bike",
    plateNumber: "",
    idPhoto: "",
    selfiePhoto: "",
    bankName: "",
    accountNumber: "",
    accountName: "",
  });

  const [customerTab, setCustomerTab] = useState("send");
  const [pinTarget, setPinTarget] = useState("pickup");
  const [mapSearch, setMapSearch] = useState("");
  const [mapSuggestions, setMapSuggestions] = useState([]);
  const [postingOrder, setPostingOrder] = useState(false);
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
  const [chatInput, setChatInput] = useState("");

  const [riderTab, setRiderTab] = useState("requests");
  const [soundOn, setSoundOn] = useState(true);
  const [raceAlert, setRaceAlert] = useState("");
  const [counterDrafts, setCounterDrafts] = useState({});
  const [pickupPhoto, setPickupPhoto] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [riderBankDraft, setRiderBankDraft] = useState({
    bankName: "",
    accountNumber: "",
    accountName: "",
    msg: "",
  });

  const [adminTab, setAdminTab] = useState("riders");
  const [inspectRider, setInspectRider] = useState(null);
  const [fullscreenDoc, setFullscreenDoc] = useState(null);
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [adminActionMsg, setAdminActionMsg] = useState("");

  /* ==================== SUPABASE DATA SYNC & REALTIME ==================== */
  async function loadAllData() {
    const [pRes, rRes, reqRes, offRes, msgRes, dispRes] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("riders").select("*"),
      supabase.from("requests").select("*").order("created_at", { ascending: false }),
      supabase.from("offers").select("*").order("created_at", { ascending: false }),
      supabase.from("messages").select("*").order("created_at", { ascending: true }),
      supabase.from("disputes").select("*").order("created_at", { ascending: false }),
    ]);
    if (pRes.data) setProfiles(pRes.data);
    if (rRes.data) setRiders(rRes.data);
    if (reqRes.data) setRequests(reqRes.data);
    if (offRes.data) setOffers(offRes.data);
    if (msgRes.data) setMessages(msgRes.data);
    if (dispRes.data) setDisputes(dispRes.data);
  }

  useEffect(() => {
    if (!currentUser?.id) return;
    loadAllData();

    const channel = supabase
      .channel("thego-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "requests" }, () =>
        loadAllData()
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "offers" }, () =>
        loadAllData()
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () =>
        loadAllData()
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "riders" }, () =>
        loadAllData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUser?.id]);

  const currentRider = useMemo(
    () => (currentUser ? riders.find((r) => r.id === currentUser.id) || null : null),
    [riders, currentUser]
  );

  async function routeAfterAuth(userId) {
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();

    if (error || !profile) {
      setAuthError("Account profile not found. Please sign up first.");
      return;
    }

    setCurrentUser({
      id: profile.id,
      role: profile.role,
      name: profile.full_name,
      phone: profile.phone,
      email: profile.email,
    });

    if (profile.role === "rider") {
      const { data: riderRow } = await supabase
        .from("riders")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

      if (!riderRow || riderRow.verification_status === "incomplete") {
        await loadAllData();
        setStage("rider_kyc");
      } else if (riderRow.verification_status !== "approved" || riderRow.suspended) {
        await loadAllData();
        setStage("rider_pending");
      } else {
        // Automatically mark approved rider ONLINE when they log into the app
        await supabase.from("riders").update({ online: true }).eq("id", userId);
        await loadAllData();
        setStage("app");
      }
      return;
    }

    await loadAllData();
    setStage("app");
  }

  /* ==================== REAL SUPABASE AUTH ==================== */
  async function handleAuthSubmit(e) {
    e.preventDefault();
    setAuthError("");

    if (authMode === "signup" && !termsAccepted) {
      setAuthError("Please accept the Terms and Conditions to create an account.");
      return;
    }

    setAuthLoading(true);
    try {
      if (authMode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: authInputs.email.trim(),
          password: authInputs.password,
        });
        if (error) throw error;
        const user = data.user;
        if (!user) throw new Error("Account created — please check your email to confirm.");

        const { error: profErr } = await supabase.from("profiles").insert({
          id: user.id,
          role: selectedSignupRole,
          full_name: authInputs.name.trim(),
          phone: authInputs.phone.trim(),
          email: authInputs.email.trim(),
        });
        if (profErr) throw profErr;

        if (selectedSignupRole === "rider") {
          await supabase.from("riders").insert({
            id: user.id,
            vehicle_type: "bike",
            verification_status: "incomplete",
          });
        }

        await routeAfterAuth(user.id);
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: authInputs.email.trim(),
          password: authInputs.password,
        });
        if (error) throw error;
        await routeAfterAuth(data.user.id);
      }
    } catch (err) {
      setAuthError(err.message || "Authentication failed. Please try again.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    if (currentUser?.role === "rider") {
      await supabase.from("riders").update({ online: false }).eq("id", currentUser.id);
    }
    await supabase.auth.signOut();
    setCurrentUser(null);
    setStage("auth");
  }

  /* ==================== RIDER KYC SUBMIT ==================== */
  async function handleSubmitRiderVerification(e) {
    e.preventDefault();
    if (!kycForm.idPhoto || !kycForm.selfiePhoto) {
      alert("Please upload both your Government ID photo and a clear Selfie.");
      return;
    }
    if (!kycForm.bankName.trim() || !kycForm.accountNumber.trim() || !kycForm.accountName.trim()) {
      alert("Please complete your payout bank account details.");
      return;
    }

    const { error } = await supabase.from("riders").upsert({
      id: currentUser.id,
      vehicle_type: kycForm.vehicleType,
      plate_number: kycForm.plateNumber.trim(),
      id_photo_url: kycForm.idPhoto,
      selfie_photo_url: kycForm.selfiePhoto,
      bank_name: kycForm.bankName.trim(),
      account_number: kycForm.accountNumber.trim(),
      account_name: kycForm.accountName.trim(),
      verification_status: "pending",
    });

    if (error) {
      alert("Could not submit verification: " + error.message);
      return;
    }
    await loadAllData();
    setStage("rider_pending");
  }

  /* ==================== ADMIN ACTIONS ==================== */
  async function handleAdminApproveRider(riderId) {
    const { error } = await supabase
      .from("riders")
      .update({ verification_status: "approved", suspended: false, online: true })
      .eq("id", riderId);
    if (error) {
      alert("Could not approve rider: " + error.message);
      return;
    }
    await loadAllData();
  }

  async function handleAdminRejectRider(riderId) {
    const { error } = await supabase
      .from("riders")
      .update({ verification_status: "rejected", online: false })
      .eq("id", riderId);
    if (error) {
      alert("Could not reject rider: " + error.message);
      return;
    }
    await loadAllData();
  }

  async function handlePromoteAdmin(e) {
    e.preventDefault();
    setAdminActionMsg("");
    const targetEmail = newAdminEmail.trim().toLowerCase();
    if (!targetEmail) return;

    const target = profiles.find((p) => (p.email || "").toLowerCase() === targetEmail);
    if (!target) {
      setAdminActionMsg("No account found with that email. Ask them to sign up first.");
      return;
    }

    const { error } = await supabase
      .from("profiles")
      .update({ role: "admin" })
      .eq("id", target.id);

    if (error) {
      setAdminActionMsg("Error: " + error.message);
    } else {
      setAdminActionMsg(`${target.full_name} is now an Admin.`);
      setNewAdminEmail("");
      await loadAllData();
    }
  }

  async function handleRemoveAdmin(profileId) {
    if (profileId === currentUser.id) {
      alert("You cannot remove your own admin access.");
      return;
    }
    await supabase.from("profiles").update({ role: "customer" }).eq("id", profileId);
    await loadAllData();
  }

  /* ==================== CUSTOMER MAP & REQUEST ACTIONS ==================== */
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

  async function handleCreateRequest(e) {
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

    setPostingOrder(true);
    try {
      const reqId = `REQ-${Math.floor(1000 + Math.random() * 9000)}`;
      const { error } = await supabase.from("requests").insert({
        id: reqId,
        customer_id: currentUser.id,
        status: "open",
        pickup_address: sendForm.pickupAddress.trim(),
        pickup_lat: sendForm.pickupCoords.lat,
        pickup_lng: sendForm.pickupCoords.lng,
        dropoff_address: sendForm.dropoffAddress.trim(),
        dropoff_lat: sendForm.dropoffCoords.lat,
        dropoff_lng: sendForm.dropoffCoords.lng,
        goods_description: sendForm.goodsDescription.trim(),
        recipient_phone: sendForm.recipientPhone.trim(),
        goods_photo_url: sendForm.goodsPhoto || "",
        vehicle_type: sendForm.vehicleType,
        price: amount,
        commission_rate_snapshot: settings.commissionRate,
        delivery_code: String(Math.floor(1000 + Math.random() * 9000)),
        payment_status: "unpaid",
      });

      if (error) {
        alert("Could not post request: " + error.message);
        return;
      }

      setCustomerTab("active");
      playAlertChime(soundOn);
      setSendForm((f) => ({
        ...f,
        goodsDescription: "",
        recipientPhone: "",
        goodsPhoto: "",
        price: "",
        prohibitedAck: false,
      }));
      await loadAllData();
    } catch (err) {
      alert("Network error posting request. Try again without a large photo: " + (err?.message || err));
    } finally {
      setPostingOrder(false);
    }
  }

  async function handleSendChatMessage(requestId) {
    if (!chatInput.trim()) return;
    await supabase.from("messages").insert({
      request_id: requestId,
      sender_id: currentUser.id,
      sender_role: currentUser.role,
      body: chatInput.trim(),
    });
    setChatInput("");
    await loadAllData();
  }

  /* ==================== RIDER ACTIONS ==================== */
  async function handleAcceptJob(reqId) {
    if (!currentRider || currentRider.verification_status !== "approved" || currentRider.suspended) {
      alert("Only Admin-approved riders can accept requests.");
      return;
    }
    const target = requests.find((r) => r.id === reqId);
    if (!target || target.status !== "open" || target.assigned_rider_id) {
      setRaceAlert("Another rider already took this job.");
      return;
    }

    await supabase
      .from("requests")
      .update({ status: "assigned", assigned_rider_id: currentRider.id })
      .eq("id", reqId)
      .eq("status", "open");

    setRaceAlert("");
    setRiderTab("job");
    await loadAllData();
  }

  async function handleSendCounter(reqId, delta = null) {
    if (!currentRider || currentRider.verification_status !== "approved") {
      alert("You must be verified to send counteroffers.");
      return;
    }
    const req = requests.find((r) => r.id === reqId);
    if (!req || req.status !== "open") return;
    const val = delta !== null ? Number(req.price) + delta : Number(counterDrafts[reqId]);
    if (!Number.isFinite(val) || val < settings.minPrice) {
      alert(`Counteroffer must be at least ${formatNaira(settings.minPrice)}.`);
      return;
    }
    await supabase.from("offers").insert({
      id: `OFF-${Date.now()}`,
      request_id: reqId,
      rider_id: currentRider.id,
      amount: val,
      status: "pending",
    });
    setCounterDrafts((prev) => ({ ...prev, [reqId]: "" }));
    await loadAllData();
  }

  const activeCustomerReq = useMemo(
    () =>
      requests.find(
        (r) =>
          r.customer_id === currentUser?.id &&
          ["open", "assigned", "picked_up_awaiting_payment", "in_transit", "delivered_awaiting_confirmation"].includes(
            r.status
          )
      ),
    [requests, currentUser]
  );

  const activeRiderReq = useMemo(
    () =>
      currentRider
        ? requests.find(
            (r) =>
              r.assigned_rider_id === currentRider.id &&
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
        ? requests.filter((r) => r.status === "open" && r.vehicle_type === currentRider.vehicle_type)
        : [],
    [requests, currentRider]
  );

  const getProfileById = (id) => profiles.find((p) => p.id === id) || null;
  const getRiderById = (id) => riders.find((r) => r.id === id) || null;

  /* ==================== STAGE 1: SPLASH ==================== */
  if (stage === "splash") {
    return <BlackSplashScreen onFinish={() => setStage("auth")} />;
  }

  /* ==================== STAGE 2: SIGN UP / LOG IN ==================== */
  if (stage === "auth") {
    return (
      <div className="min-h-[100dvh] w-full bg-gradient-to-b from-[#0b1f12] via-[#122b1b] to-[#eef1ee] flex flex-col justify-between px-4 pt-safe pb-safe">
        <div className="w-full max-w-[440px] mx-auto my-auto bg-white rounded-[2rem] border border-[#e4e7e4] p-6 shadow-xl">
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
              className="px-3 py-1.5 rounded-full bg-[#e8f3ec] text-[11px] font-bold text-[#1f5f34] cursor-pointer"
            >
              Intro
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5 bg-[#eef1ee] p-1 rounded-2xl mb-5">
            <button
              type="button"
              onClick={() => {
                setAuthMode("signup");
                setAuthError("");
              }}
              className={`py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                authMode === "signup" ? "bg-[#2e7d46] text-white shadow-xs" : "text-[#667085]"
              }`}
            >
              Create account
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("login");
                setAuthError("");
              }}
              className={`py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                authMode === "login" ? "bg-[#2e7d46] text-white shadow-xs" : "text-[#667085]"
              }`}
            >
              Log in
            </button>
          </div>

          {authError && (
            <div className="mb-3 p-3 rounded-2xl bg-red-50 border border-red-200 text-xs font-semibold text-[#c0392b]">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-3.5">
            {authMode === "signup" && (
              <>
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
                        className={`p-3 rounded-2xl border-2 text-left transition cursor-pointer ${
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
                minLength={6}
                value={authInputs.password}
                onChange={(e) => setAuthInputs({ ...authInputs, password: e.target.value })}
                placeholder="••••••••"
                className="w-full px-3.5 py-3 rounded-2xl border border-[#e4e7e4] text-sm focus:outline-none focus:border-[#2e7d46]"
              />
            </div>

            {authMode === "signup" && (
              <label className="flex items-start gap-2.5 bg-[#e8f3ec]/70 p-3 rounded-2xl text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-0.5 accent-[#2e7d46]"
                />
                <span className="text-[#0f1a13]">
                  I accept the <strong>THEGO Terms &amp; Conditions</strong> and Privacy Policy.
                </span>
              </label>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#2e7d46] to-[#1f5f34] hover:opacity-95 active:scale-[0.99] text-white font-bold text-sm shadow-md transition cursor-pointer disabled:opacity-60"
            >
              {authLoading
                ? "Please wait..."
                : authMode === "signup"
                ? selectedSignupRole === "rider"
                  ? "Continue to Rider Verification"
                  : "Create Customer Account"
                : "Log in"}
            </button>
          </form>

          <VasiAuthFooter />
        </div>
      </div>
    );
  }

  /* ==================== STAGE 3: MANDATORY RIDER VERIFICATION ==================== */
  if (stage === "rider_kyc") {
    return (
      <div className="min-h-[100dvh] w-full bg-[#eef1ee] px-4 pt-safe pb-safe overflow-y-auto">
        <div className="w-full max-w-[440px] mx-auto my-4 bg-white rounded-[2rem] border border-[#e4e7e4] p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#2e7d46]">
                Step 2 of 2 • Rider Verification
              </span>
              <h1 className="text-lg font-extrabold text-[#0f1a13]">Verify your identity</h1>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-full bg-[#eef1ee] text-[#0f1a13] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>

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
                    className={`py-3 rounded-2xl border-2 flex flex-col items-center gap-1 cursor-pointer ${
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

            <input
              type="text"
              value={kycForm.plateNumber}
              onChange={(e) => setKycForm({ ...kycForm, plateNumber: e.target.value })}
              placeholder="Plate number (e.g. KJA-123-XY)"
              className="w-full px-3.5 py-2.5 rounded-2xl border border-[#e4e7e4] text-sm"
            />

            <div className="grid grid-cols-2 gap-2.5">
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
                    compressImageFile(e, (url) => setKycForm((f) => ({ ...f, idPhoto: url })))
                  }
                />
              </label>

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
                    compressImageFile(e, (url) => setKycForm((f) => ({ ...f, selfiePhoto: url })))
                  }
                />
              </label>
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
    const isRejected = currentRider?.verification_status === "rejected";
    const isApproved = currentRider?.verification_status === "approved" && !currentRider?.suspended;

    return (
      <div className="min-h-[100dvh] w-full bg-[#eef1ee] flex items-center justify-center px-4 pt-safe pb-safe">
        <div className="w-full max-w-[440px] bg-white rounded-[2rem] border border-[#e4e7e4] p-6 text-center space-y-4 shadow-sm">
          <div
            className={`w-16 h-16 rounded-3xl mx-auto flex items-center justify-center ${
              isApproved
                ? "bg-[#e8f3ec] text-[#2e7d46]"
                : isRejected
                ? "bg-red-50 text-[#c0392b]"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            {isApproved ? <BadgeCheck className="w-9 h-9" /> : <ShieldCheck className="w-9 h-9" />}
          </div>

          <h1 className="text-lg font-extrabold">
            {isApproved
              ? "Verification Approved!"
              : isRejected
              ? "Verification Rejected"
              : "Pending Admin Verification"}
          </h1>
          <p className="text-xs text-[#667085] leading-relaxed">
            {isApproved
              ? "You now have a green verified badge and are ready to go Online."
              : isRejected
              ? "Your documents did not pass review. Please re-upload clear photos."
              : "Your documents are in review. You will be automatically let in once approved."}
          </p>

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
                onClick={handleLogout}
                className="w-full py-3 rounded-2xl bg-[#eef1ee] text-[#0f1a13] font-bold text-xs cursor-pointer"
              >
                Log out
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
    .filter((r) => r.payment_status === "released" || r.payment_status === "split")
    .reduce((sum, r) => {
      const comm = Math.round((Number(r.price) * Number(r.commission_rate_snapshot || 15)) / 100);
      return sum + (r.payment_status === "split" ? Math.round(comm / 2) : comm);
    }, 0);

  const activeCommission = requests
    .filter((r) => r.payment_status === "held")
    .reduce(
      (sum, r) => sum + Math.round((Number(r.price) * Number(r.commission_rate_snapshot || 15)) / 100),
      0
    );

  return (
    <div className="min-h-[100dvh] w-full bg-[#eef1ee] text-[#0f1a13] flex flex-col items-center">
      <FullscreenImageModal
        src={fullscreenDoc?.src}
        title={fullscreenDoc?.title}
        onClose={() => setFullscreenDoc(null)}
      />

      {/* ==================== CUSTOMER APP ==================== */}
      {roleType === "customer" && (
        <div className="w-full max-w-[460px] flex-1 flex flex-col pb-20">
          {customerTab === "send" && (
            <div className="flex flex-col">
              <div className="relative h-[48dvh] min-h-[280px] w-full">
                <RouteMap
                  pickupCoords={sendForm.pickupCoords}
                  dropoffCoords={sendForm.dropoffCoords}
                  pinTarget={pinTarget}
                  onMapClick={handlePinMap}
                  className="h-full w-full"
                />

                <div className="absolute top-0 inset-x-0 z-[450] px-3 pt-safe space-y-2 pointer-events-none">
                  <div className="mt-2 bg-white/95 backdrop-blur-md rounded-2xl px-3.5 py-2.5 shadow-md border border-[#e4e7e4] flex items-center justify-between pointer-events-auto">
                    <div className="text-xl font-black italic tracking-tight">
                      <span className="text-[#0f1a13]">THE</span>
                      <span className="text-[#2e7d46]">GO</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#0f1a13]">
                        Hi, {currentUser?.name?.split(" ")[0] || "there"}
                      </span>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="p-1.5 rounded-xl bg-[#eef1ee] text-[#667085] cursor-pointer"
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
                        placeholder={`Search ${pinTarget === "pickup" ? "pickup" : "drop-off"} street...`}
                        className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#eef1ee] text-xs focus:outline-none"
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

                <input
                  type="text"
                  required
                  value={sendForm.pickupAddress}
                  onChange={(e) => setSendForm({ ...sendForm, pickupAddress: e.target.value })}
                  placeholder="Pickup address"
                  className="w-full px-3.5 py-3 rounded-2xl border border-[#e4e7e4] text-sm"
                />
                <input
                  type="text"
                  required
                  value={sendForm.dropoffAddress}
                  onChange={(e) => setSendForm({ ...sendForm, dropoffAddress: e.target.value })}
                  placeholder="Drop-off address"
                  className="w-full px-3.5 py-3 rounded-2xl border border-[#e4e7e4] text-sm"
                />
                <input
                  type="text"
                  required
                  value={sendForm.goodsDescription}
                  onChange={(e) => setSendForm({ ...sendForm, goodsDescription: e.target.value })}
                  placeholder="What are you sending? (e.g. Phones, 2 cartons)"
                  className="w-full px-3.5 py-3 rounded-2xl border border-[#e4e7e4] text-sm"
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="tel"
                    value={sendForm.recipientPhone}
                    onChange={(e) => setSendForm({ ...sendForm, recipientPhone: e.target.value })}
                    placeholder="Recipient phone (opt.)"
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-[#e4e7e4] text-xs"
                  />
                  <label className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl border border-dashed border-[#2e7d46]/60 bg-[#e8f3ec]/50 text-xs font-bold text-[#1f5f34] cursor-pointer">
                    <ImageIcon className="w-4 h-4" />
                    {sendForm.goodsPhoto ? "Photo ready" : "Goods photo"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        compressImageFile(e, (url) =>
                          setSendForm((f) => ({ ...f, goodsPhoto: url }))
                        )
                      }
                    />
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5">Choose vehicle</label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { id: "bike", label: "Bike" },
                      { id: "car", label: "Car" },
                      { id: "van", label: "Van" },
                    ].map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSendForm({ ...sendForm, vehicleType: v.id })}
                        className={`min-h-[66px] rounded-2xl border-2 flex flex-col items-center justify-center gap-1 cursor-pointer ${
                          sendForm.vehicleType === v.id
                            ? "border-[#2e7d46] bg-[#e8f3ec] text-[#1f5f34]"
                            : "border-[#e4e7e4] bg-white text-[#0f1a13]"
                        }`}
                      >
                        <VehicleIcon type={v.id} className="w-5 h-5" />
                        <span className="text-xs font-extrabold">{v.label}</span>
                      </button>
                    ))}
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
                    className="w-full px-3.5 py-3 rounded-2xl border border-[#e4e7e4] text-base font-extrabold"
                  />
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
                  <span>Goods only (no passengers) and no prohibited items.</span>
                </label>

                <button
                  type="submit"
                  disabled={postingOrder}
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#2e7d46] to-[#1f5f34] text-white font-bold text-sm shadow-md cursor-pointer disabled:opacity-60"
                >
                  {postingOrder ? "Posting..." : "Post request"}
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
                        {activeCustomerReq.id} • {activeCustomerReq.vehicle_type.toUpperCase()}
                      </span>
                      <h2 className="text-base font-extrabold">
                        {activeCustomerReq.goods_description}
                      </h2>
                    </div>
                    <span className="text-base font-black">
                      {formatNaira(activeCustomerReq.price)}
                    </span>
                  </div>

                  <RouteMap
                    pickupCoords={{
                      lat: activeCustomerReq.pickup_lat,
                      lng: activeCustomerReq.pickup_lng,
                    }}
                    dropoffCoords={{
                      lat: activeCustomerReq.dropoff_lat,
                      lng: activeCustomerReq.dropoff_lng,
                    }}
                    riderCoords={(() => {
                      const rd = getRiderById(activeCustomerReq.assigned_rider_id);
                      return rd?.online && rd?.share_location
                        ? { lat: rd.current_lat, lng: rd.current_lng }
                        : null;
                    })()}
                    className="h-44 w-full rounded-2xl border border-[#e4e7e4]"
                  />

                  {activeCustomerReq.assigned_rider_id && (() => {
                    const rdProfile = getProfileById(activeCustomerReq.assigned_rider_id);
                    const rd = getRiderById(activeCustomerReq.assigned_rider_id);
                    return (
                      <div className="bg-[#e8f3ec] p-3 rounded-2xl flex items-center justify-between">
                        <div>
                          <p className="text-xs font-extrabold text-[#1f5f34] inline-flex items-center gap-1">
                            {rdProfile?.full_name || "Assigned Rider"}
                            {rd?.verification_status === "approved" && (
                              <BadgeCheck className="w-4 h-4 text-[#2e7d46]" />
                            )}
                          </p>
                          <p className="text-[11px] text-[#0f1a13]">
                            Code: <strong className="font-mono">{activeCustomerReq.delivery_code}</strong>
                          </p>
                        </div>
                        {rdProfile?.phone && (
                          <a
                            href={`tel:${rdProfile.phone}`}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#2e7d46] text-white text-xs font-bold"
                          >
                            <Phone className="w-3.5 h-3.5" /> Call
                          </a>
                        )}
                      </div>
                    );
                  })()}

                  <div className="border-t border-[#e4e7e4] pt-3 space-y-2">
                    <p className="text-xs font-bold">Chat</p>
                    <div className="max-h-36 overflow-y-auto space-y-1.5">
                      {messages
                        .filter((m) => m.request_id === activeCustomerReq.id)
                        .map((m) => (
                          <div key={m.id} className="text-xs bg-[#eef1ee] px-3 py-1.5 rounded-xl">
                            <strong className="capitalize">{m.sender_role}:</strong> {m.body}
                          </div>
                        ))}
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
                        onClick={() => handleSendChatMessage(activeCustomerReq.id)}
                        className="px-3.5 py-2 rounded-xl bg-[#2e7d46] text-white text-xs font-bold cursor-pointer"
                      >
                        Send
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {customerTab === "history" && (
            <div className="px-3 pt-safe space-y-2.5 mt-2">
              {requests
                .filter((r) => r.customer_id === currentUser.id)
                .map((item) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-3xl border border-[#e4e7e4] p-4 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold">{item.id}</span>
                      <span className="font-bold uppercase text-[#2e7d46]">{item.status}</span>
                    </div>
                    <p className="text-sm font-bold">{item.goods_description}</p>
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold">{formatNaira(item.price)}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setSendForm((f) => ({
                            ...f,
                            pickupAddress: item.pickup_address,
                            dropoffAddress: item.dropoff_address,
                            goodsDescription: item.goods_description,
                            vehicleType: item.vehicle_type,
                            price: String(item.price),
                          }));
                          setCustomerTab("send");
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#e8f3ec] text-[#1f5f34] font-bold cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Send again
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}

          {customerTab === "profile" && (
            <div className="px-3 pt-safe mt-2">
              <div className="bg-white rounded-[2rem] border border-[#e4e7e4] p-5 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold">{currentUser?.name}</h2>
                  <p className="text-xs text-[#667085]">{currentUser?.email}</p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3 py-2 rounded-xl bg-[#eef1ee] text-xs font-bold cursor-pointer"
                >
                  Log out
                </button>
              </div>
            </div>
          )}

          <nav className="fixed bottom-0 inset-x-0 flex justify-center z-50 pointer-events-none">
            <div className="w-full max-w-[460px] bg-white/95 backdrop-blur-md border-t border-[#e4e7e4] px-2 pt-2 pb-safe flex items-center justify-around pointer-events-auto">
              {[
                { id: "send", label: "Send", icon: Package },
                { id: "active", label: "Active", icon: Route },
                { id: "history", label: "History", icon: History },
                { id: "profile", label: "Profile", icon: User },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCustomerTab(t.id)}
                    className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer ${
                      customerTab === t.id ? "text-[#2e7d46]" : "text-[#667085]"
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

      {/* ==================== RIDER APP (COLORFUL BIG DASHBOARD + LIVE MAP + SETTINGS) ==================== */}
      {roleType === "rider" && currentRider && (
        <div className="w-full max-w-[460px] flex-1 flex flex-col px-3 pt-safe pb-24 space-y-3 mt-2">
          {/* Colorful Hero Dashboard */}
          <div className="bg-gradient-to-br from-[#0f2918] via-[#1c4b2c] to-[#2e7d46] text-white rounded-[2rem] p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-200">
                  <VehicleIcon type={currentRider.vehicle_type} className="w-3.5 h-3.5" />
                  {currentRider.vehicle_type} Rider
                  {currentRider.plate_number ? ` • ${currentRider.plate_number}` : ""}
                </div>
                <h2 className="text-xl font-black inline-flex items-center gap-1.5 mt-0.5">
                  {currentUser.name}
                  {currentRider.verification_status === "approved" && (
                    <BadgeCheck className="w-5 h-5 text-emerald-300" />
                  )}
                </h2>
              </div>

              <button
                type="button"
                onClick={async () => {
                  await supabase
                    .from("riders")
                    .update({ online: !currentRider.online })
                    .eq("id", currentRider.id);
                  await loadAllData();
                }}
                className={`px-4 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer transition ${
                  currentRider.online
                    ? "bg-emerald-400 text-[#0f2918]"
                    : "bg-white/20 text-white"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    currentRider.online ? "bg-[#0f2918] animate-pulse" : "bg-white/60"
                  }`}
                />
                {currentRider.online ? "ONLINE" : "OFFLINE"}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="bg-white/15 backdrop-blur-xs rounded-2xl p-3">
                <p className="text-[10px] text-emerald-100 font-semibold">Earnings</p>
                <p className="text-sm font-black mt-0.5">
                  {formatNaira(currentRider.net_earnings)}
                </p>
              </div>
              <div className="bg-white/15 backdrop-blur-xs rounded-2xl p-3">
                <p className="text-[10px] text-emerald-100 font-semibold">Completed</p>
                <p className="text-sm font-black mt-0.5">{currentRider.completed_count}</p>
              </div>
              <div className="bg-white/15 backdrop-blur-xs rounded-2xl p-3">
                <p className="text-[10px] text-emerald-100 font-semibold">Open Jobs</p>
                <p className="text-sm font-black mt-0.5">{openJobsForRider.length}</p>
              </div>
            </div>
          </div>

          {raceAlert && (
            <div className="bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold px-4 py-3 rounded-2xl flex items-center justify-between">
              <span>{raceAlert}</span>
              <button type="button" onClick={() => setRaceAlert("")} className="underline">
                OK
              </button>
            </div>
          )}

          {riderTab === "requests" && (
            <div className="space-y-3">
              {/* Live Map for Rider */}
              <div className="bg-white rounded-[2rem] border border-[#e4e7e4] overflow-hidden shadow-xs">
                <RouteMap
                  pickupCoords={{
                    lat: openJobsForRider[0]?.pickup_lat || currentRider.current_lat || 6.5244,
                    lng: openJobsForRider[0]?.pickup_lng || currentRider.current_lng || 3.3792,
                  }}
                  dropoffCoords={
                    openJobsForRider[0]
                      ? {
                          lat: openJobsForRider[0].dropoff_lat,
                          lng: openJobsForRider[0].dropoff_lng,
                        }
                      : null
                  }
                  riderCoords={{
                    lat: currentRider.current_lat || 6.5244,
                    lng: currentRider.current_lng || 3.3792,
                  }}
                  className="h-48 w-full"
                />
                <div className="px-4 py-2.5 bg-white flex items-center justify-between text-xs">
                  <span className="font-bold inline-flex items-center gap-1.5 text-[#1f5f34]">
                    <MapPin className="w-3.5 h-3.5" /> Live dispatch radar
                  </span>
                  <span className="text-[#667085]">
                    {openJobsForRider.length} available nearby
                  </span>
                </div>
              </div>

              {openJobsForRider.length === 0 ? (
                <div className="bg-white rounded-[2rem] border border-[#e4e7e4] p-7 text-center text-xs text-[#667085] space-y-1">
                  <Package className="w-8 h-8 text-[#2e7d46] mx-auto mb-1" />
                  <p className="font-bold text-[#0f1a13]">Waiting for new requests</p>
                  <p>
                    You are Online! New {currentRider.vehicle_type.toUpperCase()} requests will pop
                    up here automatically.
                  </p>
                </div>
              ) : (
                openJobsForRider.map((req) => (
                  <div
                    key={req.id}
                    className="bg-white rounded-[2rem] border-2 border-[#e8f3ec] p-4 space-y-3 shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-[#e8f3ec] text-[#1f5f34]">
                        {req.id} • {req.vehicle_type}
                      </span>
                      <span className="text-lg font-black text-[#0f1a13]">
                        {formatNaira(req.price)}
                      </span>
                    </div>
                    <p className="text-sm font-bold">{req.goods_description}</p>
                    <p className="text-xs text-[#667085]">
                      <strong>Pickup:</strong> {req.pickup_address}
                      <br />
                      <strong>Drop-off:</strong> {req.dropoff_address}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleAcceptJob(req.id)}
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#2e7d46] to-[#1f5f34] text-white text-xs font-extrabold cursor-pointer shadow-sm"
                    >
                      Accept Job • {formatNaira(req.price)}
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
                        Offer
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {riderTab === "job" && (
            <div className="bg-white rounded-[2rem] border border-[#e4e7e4] p-4 space-y-3 text-xs">
              {!activeRiderReq ? (
                <p className="text-center text-[#667085] py-8">No active job right now.</p>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-[#2e7d46]">
                      {activeRiderReq.id} • {activeRiderReq.status}
                    </span>
                    <span className="font-black">{formatNaira(activeRiderReq.price)}</span>
                  </div>
                  <RouteMap
                    pickupCoords={{
                      lat: activeRiderReq.pickup_lat,
                      lng: activeRiderReq.pickup_lng,
                    }}
                    dropoffCoords={{
                      lat: activeRiderReq.dropoff_lat,
                      lng: activeRiderReq.dropoff_lng,
                    }}
                    riderCoords={{
                      lat: currentRider.current_lat || 6.5244,
                      lng: currentRider.current_lng || 3.3792,
                    }}
                    className="h-44 w-full rounded-2xl border border-[#e4e7e4]"
                  />
                  <p>
                    <strong>Pickup:</strong> {activeRiderReq.pickup_address}
                  </p>
                  <p>
                    <strong>Drop-off:</strong> {activeRiderReq.dropoff_address}
                  </p>
                  {activeRiderReq.recipient_phone && (
                    <a
                      href={`tel:${activeRiderReq.recipient_phone}`}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#2e7d46] text-white font-bold"
                    >
                      <Phone className="w-3.5 h-3.5" /> Call Recipient
                    </a>
                  )}
                  <div className="border-t border-[#e4e7e4] pt-2 space-y-1.5">
                    {messages
                      .filter((m) => m.request_id === activeRiderReq.id)
                      .map((m) => (
                        <div key={m.id} className="bg-[#eef1ee] px-3 py-1.5 rounded-xl">
                          <strong className="capitalize">{m.sender_role}:</strong> {m.body}
                        </div>
                      ))}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Message customer..."
                        className="flex-1 px-3 py-2 rounded-xl border border-[#e4e7e4]"
                      />
                      <button
                        type="button"
                        onClick={() => handleSendChatMessage(activeRiderReq.id)}
                        className="px-3.5 py-2 rounded-xl bg-[#2e7d46] text-white font-bold cursor-pointer"
                      >
                        Send
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {riderTab === "history" && (
            <div className="space-y-2">
              {requests.filter((r) => r.assigned_rider_id === currentRider.id).length === 0 ? (
                <div className="bg-white rounded-[2rem] border border-[#e4e7e4] p-8 text-center text-xs text-[#667085]">
                  Completed deliveries will show up here.
                </div>
              ) : (
                requests
                  .filter((r) => r.assigned_rider_id === currentRider.id)
                  .map((r) => (
                    <div
                      key={r.id}
                      className="bg-white rounded-2xl border border-[#e4e7e4] p-3.5 flex items-center justify-between text-xs"
                    >
                      <span className="font-bold">
                        {r.id} • {r.status}
                      </span>
                      <span className="font-extrabold text-[#1f5f34]">
                        {formatNaira(r.price)}
                      </span>
                    </div>
                  ))
              )}
            </div>
          )}

          {riderTab === "settings" && (
            <div className="bg-white rounded-[2rem] border border-[#e4e7e4] p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-extrabold text-sm inline-flex items-center gap-1">
                    {currentUser.name}
                    {currentRider.verification_status === "approved" && (
                      <BadgeCheck className="w-4 h-4 text-[#2e7d46]" />
                    )}
                  </p>
                  <p className="text-[#667085]">{currentUser.email}</p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3 py-2 rounded-xl bg-red-50 text-[#c0392b] font-bold cursor-pointer"
                >
                  Log out
                </button>
              </div>

              <div className="border-t border-[#e4e7e4] pt-3 space-y-2.5">
                <p className="font-extrabold flex items-center gap-1.5">
                  <Bell className="w-4 h-4 text-[#2e7d46]" /> Preferences
                </p>
                <div className="flex items-center justify-between bg-[#eef1ee] p-3 rounded-xl">
                  <span className="font-semibold">New job sound alerts</span>
                  <button
                    type="button"
                    onClick={() => setSoundOn((s) => !s)}
                    className={`px-3 py-1 rounded-full font-bold cursor-pointer ${
                      soundOn ? "bg-[#2e7d46] text-white" : "bg-white text-[#667085]"
                    }`}
                  >
                    {soundOn ? "On" : "Off"}
                  </button>
                </div>
                <div className="flex items-center justify-between bg-[#eef1ee] p-3 rounded-xl">
                  <span className="font-semibold">Share live GPS on active trip</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await supabase
                        .from("riders")
                        .update({ share_location: !currentRider.share_location })
                        .eq("id", currentRider.id);
                      await loadAllData();
                    }}
                    className={`px-3 py-1 rounded-full font-bold cursor-pointer ${
                      currentRider.share_location
                        ? "bg-[#2e7d46] text-white"
                        : "bg-white text-[#667085]"
                    }`}
                  >
                    {currentRider.share_location ? "On" : "Off"}
                  </button>
                </div>
              </div>

              <div className="border-t border-[#e4e7e4] pt-3 space-y-2">
                <p className="font-extrabold flex items-center gap-1.5">
                  <Wallet className="w-4 h-4 text-[#2e7d46]" /> Payout Bank Account
                </p>
                <div className="bg-[#e8f3ec] p-3 rounded-xl text-[#1f5f34]">
                  <p>
                    <strong>{currentRider.bank_name || "Not set"}</strong> •{" "}
                    {currentRider.account_number || "—"}
                  </p>
                  <p>{currentRider.account_name || "—"}</p>
                </div>
                <input
                  type="text"
                  value={riderBankDraft.bankName}
                  onChange={(e) =>
                    setRiderBankDraft({ ...riderBankDraft, bankName: e.target.value })
                  }
                  placeholder="Update bank name"
                  className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4]"
                />
                <input
                  type="text"
                  value={riderBankDraft.accountNumber}
                  onChange={(e) =>
                    setRiderBankDraft({ ...riderBankDraft, accountNumber: e.target.value })
                  }
                  placeholder="Update account number"
                  className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!riderBankDraft.bankName.trim() || !riderBankDraft.accountNumber.trim())
                      return;
                    await supabase
                      .from("riders")
                      .update({
                        bank_name: riderBankDraft.bankName.trim(),
                        account_number: riderBankDraft.accountNumber.trim(),
                      })
                      .eq("id", currentRider.id);
                    setRiderBankDraft({
                      bankName: "",
                      accountNumber: "",
                      accountName: "",
                      msg: "Bank details updated.",
                    });
                    await loadAllData();
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#2e7d46] text-white font-bold cursor-pointer"
                >
                  Save bank details
                </button>
                {riderBankDraft.msg && (
                  <p className="text-[#2e7d46] font-semibold">{riderBankDraft.msg}</p>
                )}
              </div>
            </div>
          )}

          <nav className="fixed bottom-0 inset-x-0 flex justify-center z-50 pointer-events-none">
            <div className="w-full max-w-[460px] bg-white/95 backdrop-blur-md border-t border-[#e4e7e4] px-2 pt-2 pb-safe flex items-center justify-around pointer-events-auto">
              {[
                { id: "requests", label: "Radar", icon: Package },
                { id: "job", label: "Active", icon: Route },
                { id: "history", label: "History", icon: History },
                { id: "settings", label: "Settings", icon: Settings },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setRiderTab(t.id)}
                    className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer ${
                      riderTab === t.id ? "text-[#2e7d46]" : "text-[#667085]"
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
          <div className="bg-gradient-to-br from-[#0f2918] to-[#2e7d46] text-white rounded-[2rem] p-5 shadow-md space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-lg font-black">THEGO Admin</h1>
                <p className="text-[11px] text-emerald-200">
                  Commission rate: {settings.commissionRate}% (new jobs only)
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-xl bg-white/15 text-xs font-bold cursor-pointer"
              >
                Log out
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="bg-white/15 p-3 rounded-2xl">
                <p className="text-[11px] text-emerald-100">Commission earned</p>
                <p className="text-sm font-black">{formatNaira(totalCommissionEarned)}</p>
              </div>
              <div className="bg-white/15 p-3 rounded-2xl">
                <p className="text-[11px] text-emerald-100">Active commission</p>
                <p className="text-sm font-black">{formatNaira(activeCommission)}</p>
              </div>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {[
                { id: "riders", label: `Riders (${riders.length})` },
                { id: "deliveries", label: `Deliveries (${requests.length})` },
                { id: "states", label: "States" },
                { id: "admins", label: "Admins" },
                { id: "disputes", label: `Disputes (${disputes.length})` },
                { id: "settings", label: "Settings" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAdminTab(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
                    adminTab === tab.id
                      ? "bg-white text-[#0f2918]"
                      : "bg-white/15 text-white"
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
                riders.map((r) => {
                  const prof = getProfileById(r.id);
                  const isApproved = r.verification_status === "approved";
                  return (
                    <div
                      key={r.id}
                      className="bg-white rounded-[2rem] border border-[#e4e7e4] p-4 space-y-2.5 text-xs shadow-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-extrabold text-sm inline-flex items-center gap-1">
                            {prof?.full_name || "Rider"}
                            {isApproved && <BadgeCheck className="w-4 h-4 text-[#2e7d46]" />}
                          </p>
                          <p className="text-[#667085]">
                            {r.vehicle_type.toUpperCase()} • {r.plate_number || "No plate"} •{" "}
                            <strong
                              className={`uppercase ${
                                isApproved ? "text-[#2e7d46]" : "text-[#0f1a13]"
                              }`}
                            >
                              {r.verification_status}
                            </strong>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setInspectRider({ ...r, full_name: prof?.full_name })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#eef1ee] font-bold cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> Inspect
                        </button>
                      </div>

                      <div className="bg-[#eef1ee] p-2.5 rounded-xl">
                        <p>
                          <strong>Bank:</strong> {r.bank_name || "—"} • {r.account_number || "—"}
                        </p>
                        <p>
                          <strong>Account Name:</strong> {r.account_name || "—"}
                        </p>
                      </div>

                      <div className="flex gap-2">
                        {isApproved ? (
                          <div className="flex-1 py-2.5 rounded-xl bg-[#e8f3ec] text-[#1f5f34] font-extrabold flex items-center justify-center gap-1">
                            <CheckCircle2 className="w-4 h-4" /> Approved
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleAdminApproveRider(r.id)}
                            className="flex-1 py-2.5 rounded-xl bg-[#2e7d46] text-white font-bold cursor-pointer"
                          >
                            Approve Rider
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleAdminRejectRider(r.id)}
                          className="flex-1 py-2.5 rounded-xl bg-[#c0392b] text-white font-bold cursor-pointer"
                        >
                          {isApproved ? "Suspend" : "Reject"}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}

              {inspectRider && (
                <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4">
                  <div className="bg-white w-full max-w-[420px] rounded-[2rem] p-5 space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-extrabold">
                        KYC Documents • {inspectRider.full_name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setInspectRider(null)}
                        className="p-1.5 rounded-full bg-[#eef1ee] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-[11px] text-[#667085]">
                      Tap either image to view full screen before approving.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="font-bold mb-1">Government ID</p>
                        {inspectRider.id_photo_url ? (
                          <img
                            src={inspectRider.id_photo_url}
                            alt="ID"
                            onClick={() =>
                              setFullscreenDoc({
                                src: inspectRider.id_photo_url,
                                title: `${inspectRider.full_name} — Government ID`,
                              })
                            }
                            className="w-full h-36 object-cover rounded-xl border cursor-zoom-in"
                          />
                        ) : (
                          <div className="h-36 bg-[#eef1ee] rounded-xl flex items-center justify-center">
                            Missing
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="font-bold mb-1">Selfie</p>
                        {inspectRider.selfie_photo_url ? (
                          <img
                            src={inspectRider.selfie_photo_url}
                            alt="Selfie"
                            onClick={() =>
                              setFullscreenDoc({
                                src: inspectRider.selfie_photo_url,
                                title: `${inspectRider.full_name} — Selfie`,
                              })
                            }
                            className="w-full h-36 object-cover rounded-xl border cursor-zoom-in"
                          />
                        ) : (
                          <div className="h-36 bg-[#eef1ee] rounded-xl flex items-center justify-center">
                            Missing
                          </div>
                        )}
                      </div>
                    </div>
                    {inspectRider.verification_status !== "approved" && (
                      <button
                        type="button"
                        onClick={() => {
                          handleAdminApproveRider(inspectRider.id);
                          setInspectRider(null);
                        }}
                        className="w-full py-3 rounded-xl bg-[#2e7d46] text-white font-bold cursor-pointer"
                      >
                        Verify &amp; Approve Rider
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {adminTab === "admins" && (
            <div className="bg-white rounded-[2rem] border border-[#e4e7e4] p-4 space-y-3 text-xs">
              <p className="font-extrabold flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-[#2e7d46]" /> Manage Admins
              </p>
              <form onSubmit={handlePromoteAdmin} className="flex gap-2">
                <input
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="User email to make Admin"
                  className="flex-1 px-3 py-2 rounded-xl border border-[#e4e7e4]"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-[#2e7d46] text-white font-bold cursor-pointer"
                >
                  Add
                </button>
              </form>
              {adminActionMsg && <p className="text-[#1f5f34] font-semibold">{adminActionMsg}</p>}
              <div className="space-y-1.5 pt-1">
                {profiles
                  .filter((p) => p.role === "admin")
                  .map((adm) => (
                    <div
                      key={adm.id}
                      className="flex items-center justify-between bg-[#eef1ee] px-3 py-2.5 rounded-xl"
                    >
                      <div>
                        <p className="font-bold">{adm.full_name}</p>
                        <p className="text-[#667085]">{adm.email}</p>
                      </div>
                      {adm.id !== currentUser.id && (
                        <button
                          type="button"
                          onClick={() => handleRemoveAdmin(adm.id)}
                          className="text-[#c0392b] font-bold cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          )}

          {adminTab === "deliveries" && (
            <div className="space-y-2">
              {requests.map((r) => (
                <div
                  key={r.id}
                  className="bg-white rounded-2xl border border-[#e4e7e4] p-3.5 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-extrabold">
                      {r.id} • {r.status}
                    </p>
                    <p className="text-[#667085]">{r.goods_description}</p>
                  </div>
                  <p className="font-extrabold">{formatNaira(r.price)}</p>
                </div>
              ))}
            </div>
          )}

          {adminTab === "states" && (
            <div className="bg-white rounded-[2rem] border border-[#e4e7e4] p-4 space-y-2.5 text-xs">
              <p className="font-extrabold">Activity by location / state</p>
              {requests.length === 0 ? (
                <p className="text-[#667085]">No requests posted yet.</p>
              ) : (
                Object.entries(
                  requests.reduce((acc, r) => {
                    const parts = (r.pickup_address || "Unknown").split(",");
                    const state = (parts[parts.length - 1] || "Unknown").trim();
                    acc[state] = (acc[state] || 0) + 1;
                    return acc;
                  }, {})
                ).map(([state, count]) => (
                  <div
                    key={state}
                    className="flex items-center justify-between bg-[#eef1ee] px-3 py-2.5 rounded-xl"
                  >
                    <span className="font-bold">{state}</span>
                    <span className="text-[#1f5f34] font-extrabold">{count} requests</span>
                  </div>
                ))
              )}
            </div>
          )}

          {adminTab === "disputes" && (
            <div className="bg-white rounded-[2rem] border border-[#e4e7e4] p-6 text-center text-xs text-[#667085]">
              {disputes.length === 0 ? "No open disputes." : `${disputes.length} dispute(s) logged.`}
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
