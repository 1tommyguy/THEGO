import React, { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import {
  AlertTriangle,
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

const VASI_LOGO_URL = "";

const INITIAL_SETTINGS = {
  minPrice: 2500,
  commissionRate: 15,
  confirmationHours: 24,
  disputeTargetHours: 24,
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
      callback(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => callback("");
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function VehicleIcon({ type, className = "w-4 h-4" }) {
  if (type === "car") return <Car className={className} />;
  if (type === "van") return <Truck className={className} />;
  return <Bike className={className} />;
}

/* ==================== SPLASH ==================== */
function BlackSplashScreen({ onFinish }) {
  useEffect(() => {
    const timer = setTimeout(() => onFinish(), 4200);
    return () => clearTimeout(timer);
  }, []);

  const base = import.meta.env.BASE_URL || "/";

  return (
    <div className="min-h-[100dvh] w-full bg-black text-white flex flex-col items-center justify-center overflow-hidden relative select-none">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(46,125,70,0.18),transparent_65%)]" />
      <div className="relative w-full max-w-[412px] h-60 flex items-center justify-center">
        <img
          src={`${base}splash-bike.png`}
          alt="THEGO Bike"
          className="animate-drive-bike absolute w-64 h-auto object-contain pointer-events-none mix-blend-screen"
        />
        <img
          src={`${base}splash-van.png`}
          alt="THEGO Van"
          className="animate-drive-van-two absolute w-72 h-auto object-contain pointer-events-none mix-blend-screen"
        />
        <div className="animate-logo-auto-two flex flex-col items-center text-center z-10 px-4">
          <div className="text-5xl font-black italic tracking-tighter leading-none">
            <span className="text-white">THE</span>
            <span className="text-[#34a853]">GO</span>
          </div>
          <p className="mt-2 text-xs font-medium tracking-wide text-emerald-100/80">
            From Arrival to Doorstep
          </p>
        </div>
      </div>
    </div>
  );
}

function VasiAuthFooter() {
  return (
    <div className="pt-3.5 mt-3.5 border-t border-[#e5eae6] flex items-center justify-center">
      {VASI_LOGO_URL ? (
        <img src={VASI_LOGO_URL} alt="VASI" className="h-5 w-auto object-contain" />
      ) : (
        <span className="text-[10px] font-extrabold tracking-[0.22em] uppercase text-[#667085]">
          POWERED BY VASI
        </span>
      )}
    </div>
  );
}

/* ==================== LEAFLET MAP ==================== */
function RouteMap({
  pickupCoords,
  dropoffCoords,
  riderCoords,
  extraMarkers = [],
  pinTarget,
  onMapClick,
  className = "h-full w-full",
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layersRef = useRef([]);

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

    layersRef.current.forEach((layer) => map.removeLayer(layer));
    layersRef.current = [];

    const bounds = [];

    if (pickupCoords?.lat && pickupCoords?.lng) {
      const m = L.circleMarker([pickupCoords.lat, pickupCoords.lng], {
        radius: 8,
        color: "#ffffff",
        weight: 2.5,
        fillColor: "#2e7d46",
        fillOpacity: 1,
      })
        .bindPopup("Pickup")
        .addTo(map);
      layersRef.current.push(m);
      bounds.push([pickupCoords.lat, pickupCoords.lng]);
    }

    if (dropoffCoords?.lat && dropoffCoords?.lng) {
      const m = L.circleMarker([dropoffCoords.lat, dropoffCoords.lng], {
        radius: 8,
        color: "#ffffff",
        weight: 2.5,
        fillColor: "#0f1a13",
        fillOpacity: 1,
      })
        .bindPopup("Drop-off")
        .addTo(map);
      layersRef.current.push(m);
      bounds.push([dropoffCoords.lat, dropoffCoords.lng]);
    }

    if (riderCoords?.lat && riderCoords?.lng) {
      const m = L.circleMarker([riderCoords.lat, riderCoords.lng], {
        radius: 8,
        color: "#0f1a13",
        weight: 2,
        fillColor: "#4ade80",
        fillOpacity: 1,
      })
        .bindPopup("Rider")
        .addTo(map);
      layersRef.current.push(m);
      bounds.push([riderCoords.lat, riderCoords.lng]);
    }

    extraMarkers.forEach((pt) => {
      if (!pt?.lat || !pt?.lng) return;
      const m = L.circleMarker([pt.lat, pt.lng], {
        radius: 7,
        color: "#ffffff",
        weight: 2,
        fillColor: pt.color || "#2563eb",
        fillOpacity: 0.95,
      })
        .bindPopup(pt.label || "User")
        .addTo(map);
      layersRef.current.push(m);
      bounds.push([pt.lat, pt.lng]);
    });

    if (pickupCoords?.lat && dropoffCoords?.lat) {
      const line = L.polyline(
        [
          [pickupCoords.lat, pickupCoords.lng],
          [dropoffCoords.lat, dropoffCoords.lng],
        ],
        { color: "#2e7d46", weight: 3.5, dashArray: "6, 6" }
      ).addTo(map);
      layersRef.current.push(line);
    }

    if (bounds.length >= 2) {
      map.fitBounds(bounds, { padding: [28, 28], maxZoom: 15 });
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 13);
    }
  }, [pickupCoords, dropoffCoords, riderCoords, extraMarkers]);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div ref={containerRef} className="w-full h-full z-0" />
      {pinTarget && (
        <div className="absolute bottom-2.5 left-2.5 z-[400] bg-[#0f1a13]/90 text-white text-[10px] font-semibold px-2.5 py-1 rounded-full pointer-events-none">
          Tap map: {pinTarget === "pickup" ? "Pickup" : "Drop-off"}
        </div>
      )}
    </div>
  );
}

function FullscreenImageModal({ src, title, onClose }) {
  if (!src) return null;
  return (
    <div
      className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-3"
      onClick={onClose}
    >
      <div className="w-full max-w-[412px] flex items-center justify-between text-white mb-2">
        <span className="text-xs font-bold">{title || "Document preview"}</span>
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-full bg-white/15 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <img
        src={src}
        alt={title || "Preview"}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[82dvh] max-w-full object-contain rounded-xl border border-white/20"
      />
    </div>
  );
}

/* ==================== MAIN APP ==================== */
export default function App() {
  const [stage, setStage] = useState("splash");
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

  const [customBump, setCustomBump] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [ratingVal, setRatingVal] = useState(5);
  const [disputeReason, setDisputeReason] = useState("");
  const [showDisputeBox, setShowDisputeBox] = useState(false);

  const [riderTab, setRiderTab] = useState("requests");
  const [soundOn, setSoundOn] = useState(true);
  const [raceAlert, setRaceAlert] = useState("");
  const [counterDrafts, setCounterDrafts] = useState({});
  const [pickupPhoto, setPickupPhoto] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [riderBankDraft, setRiderBankDraft] = useState({
    bankName: "",
    accountNumber: "",
    msg: "",
  });

  const [adminTab, setAdminTab] = useState("riders");
  const [inspectRider, setInspectRider] = useState(null);
  const [fullscreenDoc, setFullscreenDoc] = useState(null);
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [adminActionMsg, setAdminActionMsg] = useState("");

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

    return () => supabase.removeChannel(channel);
  }, [currentUser?.id]);

  const currentRider = useMemo(
    () => (currentUser ? riders.find((r) => r.id === currentUser.id) || null : null),
    [riders, currentUser]
  );

  // Stream live GPS for online riders
  useEffect(() => {
    if (currentUser?.role !== "rider" || !currentRider?.online || !currentRider?.share_location) {
      return;
    }
    if (!navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        await supabase
          .from("riders")
          .update({
            current_lat: Number(pos.coords.latitude.toFixed(6)),
            current_lng: Number(pos.coords.longitude.toFixed(6)),
            updated_at: new Date().toISOString(),
          })
          .eq("id", currentRider.id);
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 10000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [currentUser?.role, currentRider?.id, currentRider?.online, currentRider?.share_location]);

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
        await supabase.from("riders").update({ online: true }).eq("id", userId);
        await loadAllData();
        setStage("app");
      }
      return;
    }

    await loadAllData();
    setStage("app");
  }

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
        if (!user) throw new Error("Account created — check your email to confirm.");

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
      setAuthError(err.message || "Authentication failed.");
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

  async function handleSubmitRiderVerification(e) {
    e.preventDefault();
    if (!kycForm.idPhoto || !kycForm.selfiePhoto) {
      alert("Upload both your Government ID and a clear Selfie.");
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
      alert("Could not submit: " + error.message);
      return;
    }
    await loadAllData();
    setStage("rider_pending");
  }

  async function handleAdminApproveRider(riderId) {
    const { error } = await supabase
      .from("riders")
      .update({ verification_status: "approved", suspended: false, online: true })
      .eq("id", riderId);
    if (error) alert(error.message);
    await loadAllData();
  }

  async function handleAdminRejectRider(riderId) {
    const { error } = await supabase
      .from("riders")
      .update({ verification_status: "rejected", online: false })
      .eq("id", riderId);
    if (error) alert(error.message);
    await loadAllData();
  }

  async function handlePromoteAdmin(e) {
    e.preventDefault();
    setAdminActionMsg("");
    const target = profiles.find(
      (p) => (p.email || "").toLowerCase() === newAdminEmail.trim().toLowerCase()
    );
    if (!target) {
      setAdminActionMsg("No account found with that email.");
      return;
    }
    const { error } = await supabase.from("profiles").update({ role: "admin" }).eq("id", target.id);
    setAdminActionMsg(error ? error.message : `${target.full_name} is now an Admin.`);
    if (!error) {
      setNewAdminEmail("");
      await loadAllData();
    }
  }

  async function handleRemoveAdmin(profileId) {
    if (profileId === currentUser.id) return;
    await supabase.from("profiles").update({ role: "customer" }).eq("id", profileId);
    await loadAllData();
  }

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
      alert("Enter pickup, drop-off, and goods description.");
      return;
    }
    if (!Number.isFinite(amount) || amount < settings.minPrice) {
      alert(`Minimum offer is ${formatNaira(settings.minPrice)}.`);
      return;
    }
    if (!sendForm.prohibitedAck) {
      alert("Confirm goods only and no prohibited items.");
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
    } finally {
      setPostingOrder(false);
    }
  }

  async function handleBumpCustomerPrice(req, addAmount) {
    const nextPrice = Number(req.price) + Number(addAmount);
    if (!Number.isFinite(nextPrice) || nextPrice < settings.minPrice) return;
    await supabase.from("requests").update({ price: nextPrice }).eq("id", req.id);
    setCustomBump("");
    await loadAllData();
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
    if (!currentRider || currentRider.verification_status !== "approved") return;
    const req = requests.find((r) => r.id === reqId);
    if (!req || req.status !== "open") return;
    const val = delta !== null ? Number(req.price) + delta : Number(counterDrafts[reqId]);
    if (!Number.isFinite(val) || val < settings.minPrice) return;
    await supabase.from("offers").insert({
      id: `OFF-${Date.now()}`,
      request_id: reqId,
      rider_id: currentRider.id,
      amount: val,
      status: "pending",
    });
    setCounterDrafts((p) => ({ ...p, [reqId]: "" }));
    await loadAllData();
  }

  const activeCustomerReq = useMemo(
    () =>
      requests.find(
        (r) =>
          r.customer_id === currentUser?.id &&
          [
            "open",
            "assigned",
            "picked_up_awaiting_payment",
            "in_transit",
            "delivered_awaiting_confirmation",
          ].includes(r.status)
      ),
    [requests, currentUser]
  );

  const activeRiderReq = useMemo(
    () =>
      currentRider
        ? requests.find(
            (r) =>
              r.assigned_rider_id === currentRider.id &&
              [
                "assigned",
                "picked_up_awaiting_payment",
                "in_transit",
                "delivered_awaiting_confirmation",
              ].includes(r.status)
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

  /* ==================== SPLASH ==================== */
  if (stage === "splash") return <BlackSplashScreen onFinish={() => setStage("auth")} />;

  /* ==================== AUTH ==================== */
  if (stage === "auth") {
    return (
      <div className="min-h-[100dvh] w-full bg-[#0a150e] flex items-center justify-center px-3 py-4">
        <div className="w-full max-w-[412px] bg-white rounded-[1.75rem] border border-[#dce3dd] p-4 shadow-2xl">
          <div className="flex items-center justify-between mb-3.5">
            <div>
              <div className="text-2xl font-black italic tracking-tight leading-none">
                <span className="text-[#0f1a13]">THE</span>
                <span className="text-[#2e7d46]">GO</span>
              </div>
              <p className="text-[11px] text-[#667085] mt-0.5">From Arrival to Doorstep</p>
            </div>
            <button
              type="button"
              onClick={() => setStage("splash")}
              className="px-2.5 py-1 rounded-full bg-[#e8f3ec] text-[10px] font-bold text-[#1f5f34] cursor-pointer"
            >
              Intro
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1 bg-[#eef1ee] p-1 rounded-xl mb-3.5">
            <button
              type="button"
              onClick={() => {
                setAuthMode("signup");
                setAuthError("");
              }}
              className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
                authMode === "signup" ? "bg-[#2e7d46] text-white" : "text-[#667085]"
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
              className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
                authMode === "login" ? "bg-[#2e7d46] text-white" : "text-[#667085]"
              }`}
            >
              Log in
            </button>
          </div>

          {authError && (
            <div className="mb-2.5 p-2.5 rounded-xl bg-red-50 border border-red-200 text-[11px] font-semibold text-[#c0392b]">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-2.5">
            {authMode === "signup" && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "customer", label: "Customer", sub: "Send goods" },
                    { id: "rider", label: "Rider", sub: "Deliver goods" },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedSignupRole(item.id)}
                      className={`p-2.5 rounded-xl border-2 text-left cursor-pointer ${
                        selectedSignupRole === item.id
                          ? "border-[#2e7d46] bg-[#e8f3ec]"
                          : "border-[#e4e7e4] bg-white"
                      }`}
                    >
                      <p className="text-xs font-extrabold text-[#0f1a13]">{item.label}</p>
                      <p className="text-[10px] text-[#667085]">{item.sub}</p>
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  required
                  value={authInputs.name}
                  onChange={(e) => setAuthInputs({ ...authInputs, name: e.target.value })}
                  placeholder="Full legal name"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#e4e7e4] text-xs"
                />
                <input
                  type="tel"
                  required
                  value={authInputs.phone}
                  onChange={(e) => setAuthInputs({ ...authInputs, phone: e.target.value })}
                  placeholder="Phone number"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#e4e7e4] text-xs"
                />
              </>
            )}

            <input
              type="email"
              required
              value={authInputs.email}
              onChange={(e) => setAuthInputs({ ...authInputs, email: e.target.value })}
              placeholder="Email address"
              className="w-full px-3 py-2.5 rounded-xl border border-[#e4e7e4] text-xs"
            />
            <input
              type="password"
              required
              minLength={6}
              value={authInputs.password}
              onChange={(e) => setAuthInputs({ ...authInputs, password: e.target.value })}
              placeholder="Password"
              className="w-full px-3 py-2.5 rounded-xl border border-[#e4e7e4] text-xs"
            />

            {authMode === "signup" && (
              <label className="flex items-start gap-2 bg-[#e8f3ec]/70 p-2.5 rounded-xl text-[11px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-0.5 accent-[#2e7d46]"
                />
                <span>
                  I accept the <strong>THEGO Terms &amp; Conditions</strong> and Privacy Policy.
                </span>
              </label>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#2e7d46] to-[#1f5f34] text-white font-bold text-xs shadow-md cursor-pointer disabled:opacity-60"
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

  /* ==================== RIDER KYC ==================== */
  if (stage === "rider_kyc") {
    return (
      <div className="min-h-[100dvh] w-full bg-[#0a150e] flex items-center justify-center px-3 py-4">
        <div className="w-full max-w-[412px] bg-white rounded-[1.75rem] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] font-extrabold uppercase text-[#2e7d46]">
                Rider KYC
              </span>
              <h1 className="text-base font-extrabold">Verify your identity</h1>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-full bg-[#eef1ee] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmitRiderVerification} className="space-y-2.5 text-xs">
            <div className="grid grid-cols-3 gap-1.5">
              {["bike", "car", "van"].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setKycForm({ ...kycForm, vehicleType: v })}
                  className={`py-2.5 rounded-xl border-2 flex flex-col items-center gap-0.5 capitalize font-bold cursor-pointer ${
                    kycForm.vehicleType === v
                      ? "border-[#2e7d46] bg-[#e8f3ec] text-[#1f5f34]"
                      : "border-[#e4e7e4]"
                  }`}
                >
                  <VehicleIcon type={v} />
                  <span>{v}</span>
                </button>
              ))}
            </div>
            <input
              type="text"
              value={kycForm.plateNumber}
              onChange={(e) => setKycForm({ ...kycForm, plateNumber: e.target.value })}
              placeholder="Plate number"
              className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4]"
            />
            <div className="grid grid-cols-2 gap-2">
              <label className="h-24 rounded-xl border-2 border-dashed border-[#2e7d46]/50 bg-[#e8f3ec]/40 flex flex-col items-center justify-center p-1.5 cursor-pointer overflow-hidden">
                {kycForm.idPhoto ? (
                  <img src={kycForm.idPhoto} alt="ID" className="w-full h-full object-cover rounded-lg" />
                ) : (
                  <>
                    <FileCheck2 className="w-5 h-5 text-[#2e7d46]" />
                    <span className="text-[10px] font-bold">ID Card</span>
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
              <label className="h-24 rounded-xl border-2 border-dashed border-[#2e7d46]/50 bg-[#e8f3ec]/40 flex flex-col items-center justify-center p-1.5 cursor-pointer overflow-hidden">
                {kycForm.selfiePhoto ? (
                  <img src={kycForm.selfiePhoto} alt="Selfie" className="w-full h-full object-cover rounded-lg" />
                ) : (
                  <>
                    <Camera className="w-5 h-5 text-[#2e7d46]" />
                    <span className="text-[10px] font-bold">Selfie</span>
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
            <input
              type="text"
              required
              value={kycForm.bankName}
              onChange={(e) => setKycForm({ ...kycForm, bankName: e.target.value })}
              placeholder="Bank name"
              className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4]"
            />
            <input
              type="text"
              required
              value={kycForm.accountNumber}
              onChange={(e) => setKycForm({ ...kycForm, accountNumber: e.target.value })}
              placeholder="Account number"
              className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4]"
            />
            <input
              type="text"
              required
              value={kycForm.accountName}
              onChange={(e) => setKycForm({ ...kycForm, accountName: e.target.value })}
              placeholder="Account name"
              className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4]"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#2e7d46] text-white font-bold cursor-pointer"
            >
              Submit for Approval
            </button>
          </form>
        </div>
      </div>
    );
  }

  /* ==================== RIDER PENDING ==================== */
  if (stage === "rider_pending") {
    const isRejected = currentRider?.verification_status === "rejected";
    const isApproved = currentRider?.verification_status === "approved" && !currentRider?.suspended;
    return (
      <div className="min-h-[100dvh] w-full bg-[#0a150e] flex items-center justify-center px-3">
        <div className="w-full max-w-[412px] bg-white rounded-[1.75rem] p-5 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl mx-auto bg-[#e8f3ec] text-[#2e7d46] flex items-center justify-center">
            {isApproved ? <BadgeCheck className="w-8 h-8" /> : <ShieldCheck className="w-8 h-8" />}
          </div>
          <h1 className="text-base font-extrabold">
            {isApproved ? "Approved!" : isRejected ? "Rejected" : "Pending Verification"}
          </h1>
          <p className="text-xs text-[#667085]">
            {isApproved
              ? "Your verified badge is active."
              : isRejected
              ? "Please re-upload clear photos."
              : "Admin is reviewing your ID & selfie."}
          </p>
          {isApproved ? (
            <button
              type="button"
              onClick={() => setStage("app")}
              className="w-full py-3 rounded-xl bg-[#2e7d46] text-white font-bold text-xs cursor-pointer"
            >
              Enter Rider App
            </button>
          ) : (
            <div className="space-y-2">
              {isRejected && (
                <button
                  type="button"
                  onClick={() => setStage("rider_kyc")}
                  className="w-full py-2.5 rounded-xl bg-[#2e7d46] text-white font-bold text-xs cursor-pointer"
                >
                  Re-submit
                </button>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2.5 rounded-xl bg-[#eef1ee] font-bold text-xs cursor-pointer"
              >
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ==================== APP SHELL (STRICT 412px PHONE FRAME) ==================== */
  const roleType = currentUser?.role || "customer";

  const totalCommissionEarned = requests
    .filter((r) => r.payment_status === "released" || r.payment_status === "split")
    .reduce(
      (sum, r) => sum + Math.round((Number(r.price) * Number(r.commission_rate_snapshot || 15)) / 100),
      0
    );

  const activeCommission = requests
    .filter((r) => r.payment_status === "held")
    .reduce(
      (sum, r) => sum + Math.round((Number(r.price) * Number(r.commission_rate_snapshot || 15)) / 100),
      0
    );

  const userLocationMarkers = useMemo(() => {
    const riderPins = riders
      .filter((r) => r.current_lat && r.current_lng)
      .map((r) => {
        const p = getProfileById(r.id);
        return {
          lat: r.current_lat,
          lng: r.current_lng,
          color: r.online ? "#22c55e" : "#64748b",
          label: `Rider: ${p?.full_name || "Rider"} (${r.online ? "Online" : "Offline"})`,
        };
      });
    const reqPins = requests
      .filter((r) => r.pickup_lat && r.pickup_lng)
      .slice(0, 20)
      .map((r) => ({
        lat: r.pickup_lat,
        lng: r.pickup_lng,
        color: "#0f1a13",
        label: `Pickup ${r.id}: ${r.pickup_address}`,
      }));
    return [...riderPins, ...reqPins];
  }, [riders, requests, profiles]);

  return (
    <div className="min-h-[100dvh] w-full bg-[#0a150e] text-[#0f1a13] flex justify-center">
      <FullscreenImageModal
        src={fullscreenDoc?.src}
        title={fullscreenDoc?.title}
        onClose={() => setFullscreenDoc(null)}
      />

      <div className="w-full max-w-[412px] min-h-[100dvh] bg-[#f4f6f4] flex flex-col relative shadow-2xl overflow-x-hidden">
        {/* ==================== CUSTOMER ==================== */}
        {roleType === "customer" && (
          <>
            <div className="flex-1 flex flex-col pb-16">
              {customerTab === "send" && (
                <div className="flex flex-col">
                  <div className="relative h-[44dvh] min-h-[240px] w-full">
                    <RouteMap
                      pickupCoords={sendForm.pickupCoords}
                      dropoffCoords={sendForm.dropoffCoords}
                      pinTarget={pinTarget}
                      onMapClick={handlePinMap}
                      className="h-full w-full"
                    />
                    <div className="absolute top-0 inset-x-0 z-[450] p-2.5 space-y-1.5 pointer-events-none">
                      <div className="bg-white/95 backdrop-blur-md rounded-xl px-3 py-2 shadow border border-[#e4e7e4] flex items-center justify-between pointer-events-auto">
                        <div className="text-lg font-black italic leading-none">
                          <span>THE</span>
                          <span className="text-[#2e7d46]">GO</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-bold">
                            {currentUser?.name?.split(" ")[0]}
                          </span>
                          <button
                            type="button"
                            onClick={handleLogout}
                            className="p-1 rounded-lg bg-[#eef1ee] cursor-pointer"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="bg-white/95 backdrop-blur-md rounded-xl p-1.5 shadow border border-[#e4e7e4] space-y-1 pointer-events-auto">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setPinTarget("pickup")}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                              pinTarget === "pickup" ? "bg-[#2e7d46] text-white" : "bg-[#eef1ee]"
                            }`}
                          >
                            Pickup
                          </button>
                          <button
                            type="button"
                            onClick={() => setPinTarget("dropoff")}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                              pinTarget === "dropoff" ? "bg-[#0f1a13] text-white" : "bg-[#eef1ee]"
                            }`}
                          >
                            Drop-off
                          </button>
                          <button
                            type="button"
                            onClick={locateMe}
                            className="ml-auto inline-flex items-center gap-0.5 px-2 py-1 rounded-full bg-[#e8f3ec] text-[#1f5f34] text-[10px] font-bold cursor-pointer"
                          >
                            <Crosshair className="w-3 h-3" /> GPS
                          </button>
                        </div>
                        <div className="relative">
                          <Search className="w-3 h-3 text-[#667085] absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={mapSearch}
                            onChange={(e) => handleMapSearch(e.target.value)}
                            placeholder="Search street or landmark..."
                            className="w-full pl-7 pr-2.5 py-1.5 rounded-lg bg-[#eef1ee] text-[11px]"
                          />
                        </div>
                        {mapSuggestions.length > 0 && (
                          <div className="bg-white border rounded-lg divide-y max-h-28 overflow-y-auto">
                            {mapSuggestions.map((s) => (
                              <button
                                key={s.place_id}
                                type="button"
                                onClick={() => pickMapSuggestion(s)}
                                className="w-full text-left px-2.5 py-1.5 text-[10px] hover:bg-[#e8f3ec] cursor-pointer"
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
                    className="-mt-4 relative z-[460] bg-white rounded-t-[1.5rem] border-t border-[#e4e7e4] p-3.5 space-y-2.5 shadow-lg"
                  >
                    <div className="w-9 h-1 bg-[#dce3dd] rounded-full mx-auto" />
                    <div className="flex items-center justify-between">
                      <h1 className="text-base font-extrabold">Send now</h1>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#e8f3ec] text-[#1f5f34]">
                        Goods only
                      </span>
                    </div>

                    <input
                      type="text"
                      required
                      value={sendForm.pickupAddress}
                      onChange={(e) => setSendForm({ ...sendForm, pickupAddress: e.target.value })}
                      placeholder="Pickup address"
                      className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                    />
                    <input
                      type="text"
                      required
                      value={sendForm.dropoffAddress}
                      onChange={(e) => setSendForm({ ...sendForm, dropoffAddress: e.target.value })}
                      placeholder="Drop-off address"
                      className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                    />
                    <input
                      type="text"
                      required
                      value={sendForm.goodsDescription}
                      onChange={(e) =>
                        setSendForm({ ...sendForm, goodsDescription: e.target.value })
                      }
                      placeholder="Goods (e.g. Phones, 2 cartons)"
                      className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                    />

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="tel"
                        value={sendForm.recipientPhone}
                        onChange={(e) =>
                          setSendForm({ ...sendForm, recipientPhone: e.target.value })
                        }
                        placeholder="Recipient phone"
                        className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                      />
                      <label className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl border border-dashed border-[#2e7d46]/60 bg-[#e8f3ec]/50 text-[11px] font-bold text-[#1f5f34] cursor-pointer">
                        <ImageIcon className="w-3.5 h-3.5" />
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

                    <div className="grid grid-cols-3 gap-1.5">
                      {["bike", "car", "van"].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setSendForm({ ...sendForm, vehicleType: v })}
                          className={`py-2 rounded-xl border-2 flex flex-col items-center gap-0.5 capitalize cursor-pointer ${
                            sendForm.vehicleType === v
                              ? "border-[#2e7d46] bg-[#e8f3ec] text-[#1f5f34]"
                              : "border-[#e4e7e4] bg-white"
                          }`}
                        >
                          <VehicleIcon type={v} />
                          <span className="text-[11px] font-extrabold">{v}</span>
                        </button>
                      ))}
                    </div>

                    <input
                      type="number"
                      min={settings.minPrice}
                      step="100"
                      required
                      value={sendForm.price}
                      onChange={(e) => setSendForm({ ...sendForm, price: e.target.value })}
                      placeholder={`Price offer (from ₦${settings.minPrice})`}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#e4e7e4] text-sm font-extrabold"
                    />

                    <label className="flex items-start gap-2 bg-[#eef1ee] p-2 rounded-xl text-[11px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sendForm.prohibitedAck}
                        onChange={(e) =>
                          setSendForm({ ...sendForm, prohibitedAck: e.target.checked })
                        }
                        className="mt-0.5 accent-[#2e7d46]"
                      />
                      <span>Goods only, no prohibited items.</span>
                    </label>

                    <button
                      type="submit"
                      disabled={postingOrder}
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-[#2e7d46] to-[#1f5f34] text-white font-bold text-xs shadow cursor-pointer disabled:opacity-60"
                    >
                      {postingOrder ? "Posting..." : "Post request"}
                    </button>
                  </form>
                </div>
              )}

              {customerTab === "active" && (
                <div className="p-2.5 space-y-2.5">
                  {!activeCustomerReq ? (
                    <div className="bg-white rounded-2xl border border-[#e4e7e4] p-6 text-center space-y-2.5">
                      <Package className="w-8 h-8 text-[#2e7d46] mx-auto" />
                      <p className="text-xs font-bold">No active delivery</p>
                      <button
                        type="button"
                        onClick={() => setCustomerTab("send")}
                        className="px-4 py-2.5 rounded-xl bg-[#2e7d46] text-white text-xs font-bold cursor-pointer"
                      >
                        Send goods now
                      </button>
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl border border-[#e4e7e4] p-3 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-[10px] font-extrabold uppercase text-[#2e7d46]">
                            {activeCustomerReq.id} • {activeCustomerReq.vehicle_type} •{" "}
                            {activeCustomerReq.status.replaceAll("_", " ")}
                          </span>
                          <h2 className="text-sm font-extrabold">
                            {activeCustomerReq.goods_description}
                          </h2>
                        </div>
                        <span className="text-sm font-black">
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
                        className="h-36 w-full rounded-xl border border-[#e4e7e4]"
                      />

                      {/* BEFORE RIDER ACCEPTS: Boost chips (+500 / +1000) & offers — NO CHAT */}
                      {activeCustomerReq.status === "open" && (
                        <div className="space-y-2 pt-1">
                          <div className="bg-[#e8f3ec] rounded-xl p-2.5 space-y-1.5">
                            <p className="text-[11px] font-extrabold text-[#1f5f34]">
                              Boost offer to attract riders faster
                            </p>
                            <div className="flex gap-1.5">
                              {[500, 1000].map((amt) => (
                                <button
                                  key={amt}
                                  type="button"
                                  onClick={() => handleBumpCustomerPrice(activeCustomerReq, amt)}
                                  className="flex-1 py-2 rounded-lg bg-[#2e7d46] text-white text-xs font-extrabold cursor-pointer"
                                >
                                  +₦{amt}
                                </button>
                              ))}
                              <input
                                type="number"
                                step="100"
                                value={customBump}
                                onChange={(e) => setCustomBump(e.target.value)}
                                placeholder="+₦"
                                className="w-20 px-2 py-1.5 rounded-lg bg-white border text-xs"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  handleBumpCustomerPrice(activeCustomerReq, Number(customBump))
                                }
                                className="px-2.5 py-1.5 rounded-lg bg-[#0f1a13] text-white text-xs font-bold cursor-pointer"
                              >
                                Add
                              </button>
                            </div>
                          </div>

                          {offers.filter((o) => o.request_id === activeCustomerReq.id).length > 0 && (
                            <div className="space-y-1">
                              <p className="text-[11px] font-bold">Rider counteroffers</p>
                              {offers
                                .filter((o) => o.request_id === activeCustomerReq.id)
                                .map((off) => (
                                  <div
                                    key={off.id}
                                    className="flex items-center justify-between bg-[#eef1ee] px-2.5 py-2 rounded-xl text-xs"
                                  >
                                    <span className="font-bold">
                                      {formatNaira(off.amount)} ({off.status})
                                    </span>
                                    {off.status === "pending" && (
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          await supabase
                                            .from("requests")
                                            .update({
                                              status: "assigned",
                                              price: off.amount,
                                              assigned_rider_id: off.rider_id,
                                            })
                                            .eq("id", activeCustomerReq.id);
                                          await supabase
                                            .from("offers")
                                            .update({ status: "accepted" })
                                            .eq("id", off.id);
                                          await loadAllData();
                                        }}
                                        className="px-2.5 py-1 rounded-lg bg-[#2e7d46] text-white font-bold cursor-pointer"
                                      >
                                        Accept
                                      </button>
                                    )}
                                  </div>
                                ))}
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={async () => {
                              await supabase
                                .from("requests")
                                .update({ status: "cancelled" })
                                .eq("id", activeCustomerReq.id);
                              await loadAllData();
                            }}
                            className="w-full py-2 rounded-xl bg-[#eef1ee] text-[#c0392b] text-xs font-bold cursor-pointer"
                          >
                            Cancel request
                          </button>
                        </div>
                      )}

                      {/* AFTER RIDER ACCEPTS: Rider card + Call + Chat */}
                      {activeCustomerReq.status !== "open" &&
                        activeCustomerReq.assigned_rider_id &&
                        (() => {
                          const rdProfile = getProfileById(activeCustomerReq.assigned_rider_id);
                          const rd = getRiderById(activeCustomerReq.assigned_rider_id);
                          return (
                            <>
                              <div className="bg-[#e8f3ec] p-2.5 rounded-xl flex items-center justify-between">
                                <div>
                                  <p className="text-xs font-extrabold text-[#1f5f34] inline-flex items-center gap-1">
                                    {rdProfile?.full_name || "Assigned Rider"}
                                    {rd?.verification_status === "approved" && (
                                      <BadgeCheck className="w-4 h-4 text-[#2e7d46]" />
                                    )}
                                  </p>
                                  <p className="text-[11px]">
                                    Delivery code:{" "}
                                    <strong className="font-mono">
                                      {activeCustomerReq.delivery_code}
                                    </strong>
                                  </p>
                                </div>
                                {rdProfile?.phone && (
                                  <a
                                    href={`tel:${rdProfile.phone}`}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2e7d46] text-white text-xs font-bold"
                                  >
                                    <Phone className="w-3.5 h-3.5" /> Call
                                  </a>
                                )}
                              </div>

                              <div className="border-t border-[#e4e7e4] pt-2 space-y-1.5">
                                <p className="text-[11px] font-bold">Chat with rider</p>
                                <div className="max-h-32 overflow-y-auto space-y-1">
                                  {messages
                                    .filter((m) => m.request_id === activeCustomerReq.id)
                                    .map((m) => (
                                      <div
                                        key={m.id}
                                        className="text-xs bg-[#eef1ee] px-2.5 py-1.5 rounded-lg"
                                      >
                                        <strong className="capitalize">{m.sender_role}:</strong>{" "}
                                        {m.body}
                                      </div>
                                    ))}
                                </div>
                                <div className="flex gap-1.5">
                                  <input
                                    type="text"
                                    value={chatInput}
                                    onChange={(e) => setChatInput(e.target.value)}
                                    placeholder="Message rider..."
                                    className="flex-1 px-2.5 py-2 rounded-lg border border-[#e4e7e4] text-xs"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleSendChatMessage(activeCustomerReq.id)}
                                    className="px-3 py-2 rounded-lg bg-[#2e7d46] text-white text-xs font-bold cursor-pointer"
                                  >
                                    Send
                                  </button>
                                </div>
                              </div>
                            </>
                          );
                        })()}
                    </div>
                  )}
                </div>
              )}

              {customerTab === "history" && (
                <div className="p-2.5 space-y-2">
                  {requests
                    .filter((r) => r.customer_id === currentUser.id)
                    .map((item) => (
                      <div
                        key={item.id}
                        className="bg-white rounded-2xl border border-[#e4e7e4] p-3 space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold">{item.id}</span>
                          <span className="font-bold uppercase text-[#2e7d46]">{item.status}</span>
                        </div>
                        <p className="font-bold">{item.goods_description}</p>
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
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#e8f3ec] text-[#1f5f34] font-bold cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" /> Send again
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}

              {customerTab === "profile" && (
                <div className="p-2.5">
                  <div className="bg-white rounded-2xl border border-[#e4e7e4] p-4 flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-extrabold">{currentUser?.name}</h2>
                      <p className="text-xs text-[#667085]">{currentUser?.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="px-3 py-1.5 rounded-xl bg-red-50 text-[#c0392b] text-xs font-bold cursor-pointer"
                    >
                      Log out
                    </button>
                  </div>
                </div>
              )}
            </div>

            <nav className="fixed bottom-0 w-full max-w-[412px] bg-white border-t border-[#e4e7e4] py-1.5 px-2 flex justify-around z-50">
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
                    className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                      customerTab === t.id ? "text-[#2e7d46]" : "text-[#667085]"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </nav>
          </>
        )}

        {/* ==================== RIDER ==================== */}
        {roleType === "rider" && currentRider && (
          <>
            <div className="flex-1 p-2.5 pb-16 space-y-2.5">
              <div className="bg-gradient-to-br from-[#0f2918] via-[#1b4a2b] to-[#2e7d46] text-white rounded-2xl p-3.5 shadow space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-emerald-200 flex items-center gap-1">
                      <VehicleIcon type={currentRider.vehicle_type} className="w-3 h-3" />
                      {currentRider.vehicle_type}
                    </div>
                    <h2 className="text-base font-black inline-flex items-center gap-1">
                      {currentUser.name}
                      {currentRider.verification_status === "approved" && (
                        <BadgeCheck className="w-4 h-4 text-emerald-300" />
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
                    className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold cursor-pointer ${
                      currentRider.online ? "bg-emerald-400 text-[#0f1a13]" : "bg-white/20 text-white"
                    }`}
                  >
                    {currentRider.online ? "ONLINE" : "OFFLINE"}
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-center">
                  <div className="bg-white/15 rounded-xl p-2">
                    <p className="text-[9px] text-emerald-100">Earnings</p>
                    <p className="text-xs font-black">{formatNaira(currentRider.net_earnings)}</p>
                  </div>
                  <div className="bg-white/15 rounded-xl p-2">
                    <p className="text-[9px] text-emerald-100">Done</p>
                    <p className="text-xs font-black">{currentRider.completed_count}</p>
                  </div>
                  <div className="bg-white/15 rounded-xl p-2">
                    <p className="text-[9px] text-emerald-100">Open</p>
                    <p className="text-xs font-black">{openJobsForRider.length}</p>
                  </div>
                </div>
              </div>

              {raceAlert && (
                <div className="bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold px-3 py-2 rounded-xl flex justify-between">
                  <span>{raceAlert}</span>
                  <button type="button" onClick={() => setRaceAlert("")}>
                    OK
                  </button>
                </div>
              )}

              {riderTab === "requests" && (
                <div className="space-y-2">
                  <div className="bg-white rounded-2xl border border-[#e4e7e4] overflow-hidden">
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
                      className="h-40 w-full"
                    />
                  </div>
                  {openJobsForRider.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-[#e4e7e4] p-5 text-center text-xs text-[#667085]">
                      No open {currentRider.vehicle_type} requests right now.
                    </div>
                  ) : (
                    openJobsForRider.map((req) => (
                      <div
                        key={req.id}
                        className="bg-white rounded-2xl border border-[#e4e7e4] p-3 space-y-2"
                      >
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-[#e8f3ec] text-[#1f5f34]">
                            {req.id} • {req.vehicle_type}
                          </span>
                          <span className="text-sm font-black">{formatNaira(req.price)}</span>
                        </div>
                        <p className="text-xs font-bold">{req.goods_description}</p>
                        <p className="text-[11px] text-[#667085]">
                          {req.pickup_address} → {req.dropoff_address}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleAcceptJob(req.id)}
                          className="w-full py-2.5 rounded-xl bg-[#2e7d46] text-white text-xs font-extrabold cursor-pointer"
                        >
                          Accept • {formatNaira(req.price)}
                        </button>
                        <div className="flex gap-1">
                          {[500, 1000].map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => handleSendCounter(req.id, chip)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#e8f3ec] text-[#1f5f34] text-[11px] font-bold cursor-pointer"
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
                            placeholder="₦"
                            className="flex-1 px-2 py-1.5 rounded-lg border text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleSendCounter(req.id, null)}
                            className="px-3 py-1.5 rounded-lg bg-[#0f1a13] text-white text-[11px] font-bold cursor-pointer"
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
                <div className="bg-white rounded-2xl border border-[#e4e7e4] p-3 space-y-2 text-xs">
                  {!activeRiderReq ? (
                    <p className="text-center text-[#667085] py-6">No active job.</p>
                  ) : (
                    <>
                      <div className="flex justify-between font-extrabold">
                        <span className="text-[#2e7d46]">
                          {activeRiderReq.id} • {activeRiderReq.status}
                        </span>
                        <span>{formatNaira(activeRiderReq.price)}</span>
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
                        className="h-36 w-full rounded-xl border"
                      />
                      <p>
                        <strong>Pickup:</strong> {activeRiderReq.pickup_address}
                      </p>
                      <p>
                        <strong>Drop-off:</strong> {activeRiderReq.dropoff_address}
                      </p>
                      <div className="border-t pt-2 space-y-1.5">
                        {messages
                          .filter((m) => m.request_id === activeRiderReq.id)
                          .map((m) => (
                            <div key={m.id} className="bg-[#eef1ee] px-2.5 py-1.5 rounded-lg">
                              <strong className="capitalize">{m.sender_role}:</strong> {m.body}
                            </div>
                          ))}
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            placeholder="Message customer..."
                            className="flex-1 px-2.5 py-2 rounded-lg border"
                          />
                          <button
                            type="button"
                            onClick={() => handleSendChatMessage(activeRiderReq.id)}
                            className="px-3 py-2 rounded-lg bg-[#2e7d46] text-white font-bold cursor-pointer"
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
                <div className="space-y-1.5">
                  {requests
                    .filter((r) => r.assigned_rider_id === currentRider.id)
                    .map((r) => (
                      <div
                        key={r.id}
                        className="bg-white rounded-xl border p-3 flex justify-between text-xs"
                      >
                        <span className="font-bold">
                          {r.id} • {r.status}
                        </span>
                        <span className="font-extrabold text-[#1f5f34]">
                          {formatNaira(r.price)}
                        </span>
                      </div>
                    ))}
                </div>
              )}

              {riderTab === "settings" && (
                <div className="bg-white rounded-2xl border p-3.5 space-y-3 text-xs">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-extrabold text-sm">{currentUser.name}</p>
                      <p className="text-[#667085]">{currentUser.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="px-3 py-1.5 rounded-lg bg-red-50 text-[#c0392b] font-bold cursor-pointer"
                    >
                      Log out
                    </button>
                  </div>
                  <div className="flex justify-between items-center bg-[#eef1ee] p-2.5 rounded-xl">
                    <span className="font-semibold">Sound alerts</span>
                    <button
                      type="button"
                      onClick={() => setSoundOn((s) => !s)}
                      className="px-2.5 py-1 rounded-lg bg-[#2e7d46] text-white font-bold cursor-pointer"
                    >
                      {soundOn ? "On" : "Off"}
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    <p className="font-extrabold">Payout Bank</p>
                    <input
                      type="text"
                      value={riderBankDraft.bankName}
                      onChange={(e) =>
                        setRiderBankDraft({ ...riderBankDraft, bankName: e.target.value })
                      }
                      placeholder={currentRider.bank_name || "Bank name"}
                      className="w-full px-2.5 py-2 rounded-lg border"
                    />
                    <input
                      type="text"
                      value={riderBankDraft.accountNumber}
                      onChange={(e) =>
                        setRiderBankDraft({ ...riderBankDraft, accountNumber: e.target.value })
                      }
                      placeholder={currentRider.account_number || "Account number"}
                      className="w-full px-2.5 py-2 rounded-lg border"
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
                        setRiderBankDraft({ bankName: "", accountNumber: "", msg: "Saved." });
                        await loadAllData();
                      }}
                      className="w-full py-2 rounded-lg bg-[#2e7d46] text-white font-bold cursor-pointer"
                    >
                      Save bank
                    </button>
                    {riderBankDraft.msg && (
                      <p className="text-[#2e7d46] font-semibold">{riderBankDraft.msg}</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <nav className="fixed bottom-0 w-full max-w-[412px] bg-white border-t border-[#e4e7e4] py-1.5 px-2 flex justify-around z-50">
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
                    className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                      riderTab === t.id ? "text-[#2e7d46]" : "text-[#667085]"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </nav>
          </>
        )}

        {/* ==================== ADMIN ==================== */}
        {roleType === "admin" && (
          <div className="flex-1 p-2.5 pb-8 space-y-2.5">
            <div className="bg-gradient-to-br from-[#0f2918] to-[#2e7d46] text-white rounded-2xl p-3.5 shadow space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-base font-black leading-none">THEGO Admin</h1>
                  <p className="text-[10px] text-emerald-200 mt-0.5">
                    {profiles.length} users • {riders.length} riders • {requests.length} jobs
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-2.5 py-1.5 rounded-lg bg-white/15 text-[11px] font-bold cursor-pointer"
                >
                  Log out
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <div className="bg-white/15 p-2.5 rounded-xl">
                  <p className="text-[10px] text-emerald-100">Commission earned</p>
                  <p className="text-xs font-black">{formatNaira(totalCommissionEarned)}</p>
                </div>
                <div className="bg-white/15 p-2.5 rounded-xl">
                  <p className="text-[10px] text-emerald-100">Active commission</p>
                  <p className="text-xs font-black">{formatNaira(activeCommission)}</p>
                </div>
              </div>
              <div className="flex gap-1 overflow-x-auto pb-0.5">
                {[
                  { id: "riders", label: `Riders (${riders.length})` },
                  { id: "locations", label: "Locations" },
                  { id: "deliveries", label: `Jobs (${requests.length})` },
                  { id: "admins", label: "Admins" },
                  { id: "settings", label: "Settings" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAdminTab(tab.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                      adminTab === tab.id ? "bg-white text-[#0f1a13]" : "bg-white/15 text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {adminTab === "riders" && (
              <div className="space-y-2">
                {riders.map((r) => {
                  const prof = getProfileById(r.id);
                  const isApproved = r.verification_status === "approved";
                  return (
                    <div
                      key={r.id}
                      className="bg-white rounded-2xl border border-[#e4e7e4] p-3 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-extrabold text-sm inline-flex items-center gap-1">
                            {prof?.full_name || "Rider"}
                            {isApproved && <BadgeCheck className="w-4 h-4 text-[#2e7d46]" />}
                          </p>
                          <p className="text-[11px] text-[#667085]">
                            {r.vehicle_type.toUpperCase()} • {r.plate_number || "—"} •{" "}
                            <strong className="uppercase">{r.verification_status}</strong>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setInspectRider({ ...r, full_name: prof?.full_name })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#eef1ee] font-bold cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> Docs
                        </button>
                      </div>
                      <div className="bg-[#eef1ee] p-2 rounded-xl text-[11px]">
                        <strong>{r.bank_name || "—"}</strong> • {r.account_number || "—"} (
                        {r.account_name || "—"})
                      </div>
                      <div className="flex gap-1.5">
                        {isApproved ? (
                          <div className="flex-1 py-2 rounded-xl bg-[#e8f3ec] text-[#1f5f34] font-extrabold flex items-center justify-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleAdminApproveRider(r.id)}
                            className="flex-1 py-2 rounded-xl bg-[#2e7d46] text-white font-bold cursor-pointer"
                          >
                            Approve Rider
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleAdminRejectRider(r.id)}
                          className="flex-1 py-2 rounded-xl bg-[#c0392b] text-white font-bold cursor-pointer"
                        >
                          {isApproved ? "Suspend" : "Reject"}
                        </button>
                      </div>
                    </div>
                  );
                })}

                {inspectRider && (
                  <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-3">
                    <div className="bg-white w-full max-w-[390px] rounded-2xl p-4 space-y-2.5 text-xs">
                      <div className="flex justify-between items-center">
                        <h3 className="font-extrabold">KYC • {inspectRider.full_name}</h3>
                        <button
                          type="button"
                          onClick={() => setInspectRider(null)}
                          className="p-1 rounded-full bg-[#eef1ee] cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {["id_photo_url", "selfie_photo_url"].map((k) => (
                          <div key={k}>
                            <p className="font-bold mb-1">
                              {k === "id_photo_url" ? "ID Card" : "Selfie"}
                            </p>
                            {inspectRider[k] ? (
                              <img
                                src={inspectRider[k]}
                                alt={k}
                                onClick={() =>
                                  setFullscreenDoc({
                                    src: inspectRider[k],
                                    title: inspectRider.full_name,
                                  })
                                }
                                className="w-full h-32 object-cover rounded-xl border cursor-zoom-in"
                              />
                            ) : (
                              <div className="h-32 bg-[#eef1ee] rounded-xl flex items-center justify-center">
                                Missing
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                      {inspectRider.verification_status !== "approved" && (
                        <button
                          type="button"
                          onClick={() => {
                            handleAdminApproveRider(inspectRider.id);
                            setInspectRider(null);
                          }}
                          className="w-full py-2.5 rounded-xl bg-[#2e7d46] text-white font-bold cursor-pointer"
                        >
                          Approve Rider
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {adminTab === "locations" && (
              <div className="bg-white rounded-2xl border border-[#e4e7e4] p-3 space-y-2.5 text-xs">
                <p className="font-extrabold flex items-center gap-1">
                  <MapPin className="w-4 h-4 text-[#2e7d46]" /> User &amp; Rider Locations
                </p>
                <RouteMap
                  extraMarkers={userLocationMarkers}
                  className="h-52 w-full rounded-xl border"
                />
                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {profiles.map((p) => {
                    const r = riders.find((rd) => rd.id === p.id);
                    const latestReq = requests.find((rq) => rq.customer_id === p.id);
                    const locLabel = r
                      ? `${r.online ? "Online" : "Offline"} • ${Number(r.current_lat || 0).toFixed(4)}, ${Number(r.current_lng || 0).toFixed(4)}`
                      : latestReq?.pickup_address || "No recent pin";
                    return (
                      <div
                        key={p.id}
                        className="bg-[#eef1ee] px-2.5 py-2 rounded-xl flex justify-between items-center gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-bold truncate">
                            {p.full_name}{" "}
                            <span className="text-[10px] uppercase text-[#2e7d46]">({p.role})</span>
                          </p>
                          <p className="text-[10px] text-[#667085] truncate">{locLabel}</p>
                        </div>
                        <span className="text-[10px] font-semibold text-[#0f1a13] shrink-0">
                          {p.phone || ""}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {adminTab === "deliveries" && (
              <div className="space-y-1.5">
                {requests.map((r) => (
                  <div
                    key={r.id}
                    className="bg-white rounded-xl border p-3 flex justify-between text-xs"
                  >
                    <div>
                      <p className="font-extrabold">
                        {r.id} • {r.status}
                      </p>
                      <p className="text-[11px] text-[#667085]">{r.goods_description}</p>
                    </div>
                    <span className="font-extrabold">{formatNaira(r.price)}</span>
                  </div>
                ))}
              </div>
            )}

            {adminTab === "admins" && (
              <div className="bg-white rounded-2xl border p-3 space-y-2.5 text-xs">
                <form onSubmit={handlePromoteAdmin} className="flex gap-1.5">
                  <input
                    type="email"
                    required
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    placeholder="Email to promote"
                    className="flex-1 px-2.5 py-2 rounded-xl border"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-xl bg-[#2e7d46] text-white font-bold cursor-pointer"
                  >
                    Add
                  </button>
                </form>
                {adminActionMsg && <p className="text-[#1f5f34] font-semibold">{adminActionMsg}</p>}
                {profiles
                  .filter((p) => p.role === "admin")
                  .map((adm) => (
                    <div
                      key={adm.id}
                      className="flex justify-between items-center bg-[#eef1ee] px-2.5 py-2 rounded-xl"
                    >
                      <div>
                        <p className="font-bold">{adm.full_name}</p>
                        <p className="text-[10px] text-[#667085]">{adm.email}</p>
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
            )}

            {adminTab === "settings" && (
              <div className="bg-white rounded-2xl border p-3 space-y-2.5 text-xs">
                <div>
                  <label className="block font-bold mb-1">Commission rate (%)</label>
                  <input
                    type="number"
                    value={settings.commissionRate}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, commissionRate: Number(e.target.value || 0) }))
                    }
                    className="w-full px-2.5 py-2 rounded-xl border"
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
                    className="w-full px-2.5 py-2 rounded-xl border"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
