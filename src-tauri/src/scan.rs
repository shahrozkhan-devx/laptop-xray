use serde::Serialize;
use std::collections::{BTreeMap, HashMap};
use wmi::{COMLibrary, Variant, WMIConnection};

#[derive(Serialize)]
pub struct Section {
    pub rows: Vec<HashMap<String, Variant>>,
    pub error: Option<String>,
}

const CIM: &str = "ROOT\\CIMV2";
const WMI: &str = "ROOT\\WMI";
const STORE: &str = "ROOT\\Microsoft\\Windows\\Storage";

// SELECT queries only. Serial numbers and MAC addresses are deliberately not collected.
const QUERIES: &[(&str, &str, &str)] = &[
    ("cpu", CIM, "SELECT Name, NumberOfCores, NumberOfLogicalProcessors, MaxClockSpeed FROM Win32_Processor"),
    ("ram", CIM, "SELECT Capacity, Speed, ConfiguredClockSpeed, SMBIOSMemoryType, Manufacturer, PartNumber FROM Win32_PhysicalMemory"),
    ("disk", CIM, "SELECT Model, Size, InterfaceType, Status FROM Win32_DiskDrive"),
    ("gpu", CIM, "SELECT Name, AdapterRAM, DriverVersion, CurrentHorizontalResolution, CurrentVerticalResolution, CurrentRefreshRate FROM Win32_VideoController"),
    ("os", CIM, "SELECT Caption, Version, BuildNumber, OSArchitecture FROM Win32_OperatingSystem"),
    ("net", CIM, "SELECT Name, NetEnabled FROM Win32_NetworkAdapter WHERE PhysicalAdapter=TRUE"),
    ("usb", CIM, "SELECT Name, Status FROM Win32_PnPEntity WHERE PNPDeviceID LIKE 'USB%'"),
    ("problems", CIM, "SELECT Name, ConfigManagerErrorCode FROM Win32_PnPEntity WHERE ConfigManagerErrorCode<>0"),
    ("health", STORE, "SELECT FriendlyName, HealthStatus, MediaType FROM MSFT_PhysicalDisk"),
    ("smart", WMI, "SELECT PredictFailure, Reason FROM MSStorageDriver_FailurePredictStatus"),
    ("batteryDesign", WMI, "SELECT DesignedCapacity FROM BatteryStaticData"),
    ("batteryFull", WMI, "SELECT FullChargedCapacity FROM BatteryFullChargedCapacity"),
    ("thermal", WMI, "SELECT InstanceName, CurrentTemperature FROM MSAcpi_ThermalZoneTemperature"),
];

pub fn run() -> Result<BTreeMap<&'static str, Section>, String> {
    let mut out = BTreeMap::new();

    for &(key, ns, q) in QUERIES {
        let section = match COMLibrary::new()
            .and_then(|com| WMIConnection::with_namespace_path(ns, com.into()))
            .and_then(|conn| conn.raw_query::<HashMap<String, Variant>>(q))
        {
            Ok(rows) => Section { rows, error: None },
            Err(e) => Section {
                rows: vec![],
                error: Some(e.to_string()),
            },
        };
        out.insert(key, section);
    }

    Ok(out)
}
