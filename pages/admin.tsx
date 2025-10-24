"use client";

import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import SendGemsHearts from "./SendGemsHearts";
import { wrap } from "module";

interface DistributionData {
  distributionThreshold: number;
  firstPositionPercentage: number;
  secondPositionPercentage: number;
  thirdPositionPercentage: number;
  fourthPositionPercentage: number;
  fifthPositionPercentage: number;
  sixthPositionPercentage: number;
  seventhPositionPercentage: number;
  eighthPositionPercentage: number;
  ninthPositionPercentage: number;
  tenthPositionPercentage: number;
}

// Position labels mapping
const positionLabels: Record<
  keyof Omit<DistributionData, "distributionThreshold">,
  string
> = {
  firstPositionPercentage: "First Position Percentage",
  secondPositionPercentage: "Second Position Percentage",
  thirdPositionPercentage: "Third Position Percentage",
  fourthPositionPercentage: "Fourth Position Percentage",
  fifthPositionPercentage: "Fifth Position Percentage",
  sixthPositionPercentage: "Sixth Position Percentage",
  seventhPositionPercentage: "Seventh Position Percentage",
  eighthPositionPercentage: "Eighth Position Percentage",
  ninthPositionPercentage: "Ninth Position Percentage",
  tenthPositionPercentage: "Tenth Position Percentage",
};

const AdminPanel: React.FC = () => {
  const [distribution, setDistribution] = useState<DistributionData>({
    distributionThreshold: 0,
    firstPositionPercentage: 0,
    secondPositionPercentage: 0,
    thirdPositionPercentage: 0,
    fourthPositionPercentage: 0,
    fifthPositionPercentage: 0,
    sixthPositionPercentage: 0,
    seventhPositionPercentage: 0,
    eighthPositionPercentage: 0,
    ninthPositionPercentage: 0,
    tenthPositionPercentage: 0,
  });

  const [loading, setLoading] = useState<boolean>(false);
  const [disableFields, setDisableFields] = useState<boolean[]>(
    Array(10).fill(false)
  );
  const [stxBalance, setStxBalance] = useState<number | null>(null);
  const [sbtcBalance, setSbtcBalance] = useState<number | null>(null);
  const [feePercentage, setFeePercentage] = useState<number | string>(0);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);



  useEffect(() => {
    axios
      .get("https://api.stonezone.gg/auth/get-master-wallet-balance")
      .then((response) => {
        console.log("Wallet Balance Response:", response.data);
        setStxBalance(response.data.stxBalance || 0);
        setSbtcBalance(response.data.sbtcBalance || 0);
      })
      .catch((error) => {
        console.error("Error fetching wallet balance:", error);
      });
  }, []);

  useEffect(() => {
    axios
      .get("https://api.stonezone.gg/auth/reward-distribution-settings")
      .then((response) => {
        console.log("API Response:", response.data);
        setDistribution(response.data);
        checkDisableConditions(response.data);
      })
      .catch((error) => {
        console.error("Error fetching distribution settings:", error);
      });
  }, []);

  // calling a get api of percentage
  useEffect(() => {
    axios
      .get("https://api.stonezone.gg/auth/fee-settings")
      .then((res) => {
        const fetched = res.data.feePercentage;
        setFeePercentage(Number(fetched) || 0);
      })
      .catch((err) => {
        console.error("Error fetching fee settings:", err);
      });
  }, []);


  // 2. Debounced update function
  const updateFeePercentageAPI = async (value: number) => {
    try {
      await axios.post(
        "https://api.stonezone.gg/auth/update-fee-settings",
        { feePercentage: value },
        { headers: { "Content-Type": "application/json" } }
      );
      toast.success("Fee percentage updated");
    } catch (error: any) {
      console.error("Error updating fee:", error);
      // toast.error("Failed to update fee");
    }
  };



  const calculateTotalPercentage = () => {
    return Object.keys(positionLabels).reduce(
      (sum, key) => sum + (distribution[key as keyof DistributionData] || 0),
      0
    );
  };


  const handleInputChange = (
    position: keyof Omit<DistributionData, "distributionThreshold">,
    value: string
  ) => {
    let updatedValue = parseFloat(value) || 0;

    // ✅ Calculate the remaining available percentage
    const totalOtherValues =
      calculateTotalPercentage() - distribution[position];

    // ✅ Restrict input if sum exceeds 100
    const maxAllowed = 100 - totalOtherValues;
    if (updatedValue > maxAllowed) {
      updatedValue = maxAllowed;
    }

    const updatedDistribution = { ...distribution, [position]: updatedValue };
    setDistribution(updatedDistribution);
    checkDisableConditions(updatedDistribution);
  };


  const checkDisableConditions = (updatedDistribution: DistributionData) => {
    let total = 0;
    let newDisableFields = Array(10).fill(false);
    let updatedDistributionCopy = { ...updatedDistribution }; // Clone to modify values

    const positionKeys = Object.keys(
      positionLabels
    ) as (keyof DistributionData)[];

    for (let i = 0; i < positionKeys.length; i++) {
      total += updatedDistribution[positionKeys[i]] || 0;

      if (total === 100 || total > 100) {
        for (let j = i + 1; j < positionKeys.length; j++) {
          newDisableFields[j] = true; // ✅ Disable remaining fields
          updatedDistributionCopy[positionKeys[j]] = 0; // ✅ Reset disabled fields to 0
        }
        break;
      }
    }

    setDisableFields(newDisableFields);
    setDistribution(updatedDistributionCopy); // ✅ Update state
  };

  const handleThresholdChange = (value: string) => {
    setDistribution((prev) => ({
      ...prev,
      distributionThreshold: parseFloat(value) || 0,
    }));
  };

  const handleSave = async () => {
    if (typeof window === "undefined") return; // ✅ Ensure it's client-side
    if (distribution.distributionThreshold <= 0) {
      toast.error("Distribution Threshold must be a positive number!", {
        position: "top-left",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        closeButton: false,
        theme: "dark",
        style: {
          textAlign: "center",
          backgroundColor: "black",
          color: "white",
        },
        // progressStyle: { backgroundColor: "red" },
      });

      return; // ✅ Prevent API call if threshold is 0
    }

    try {
      setLoading(true);
      console.log("Final Threshold Value to Send:", distribution.distributionThreshold);
      const payload = { ...distribution };

      console.log("Saving Data:", payload);

      const response = await axios.post(
        "https://api.stonezone.gg/auth/update-reward-settings",
        payload
      );
      console.log("Data saved successfully:", response.data);

      toast.success(response.data.message, {
        position: "top-left",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        closeButton: false,
        draggable: true,
        theme: "dark",
        style: {
          textAlign: "center",
          backgroundColor: "black",
          color: "white",
        },
        // progressStyle: { backgroundColor: "red" },
      });
    } catch (error: any) {
      console.error("Error saving data:", error);

      toast.error(error.response?.data?.message || "An error occurred while saving data.", {
        position: "top-left",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        closeButton: false,
        theme: "dark",
        style: {
          textAlign: "center",
          backgroundColor: "black",
          color: "white",
        },
        // progressStyle: { backgroundColor: "red" },
      });
    } finally {
      setLoading(false);
    }
  };



  return (
    <div className="admin-panel">
      <h2>Funds Distribution</h2>

      <div style={{ display: 'flex', flexWrap: 'wrap', flexDirection: 'row', columnGap: '4rem', rowGap: '1rem' }}>
        <div className="threshold-container">
          <label>Threshold value:</label>
          <input
            type="number"
            min="0"
            onKeyDown={(e) => {
              if (e.key === "-" || e.key === "ArrowDown") {
                e.preventDefault(); // ✅ Blocks minus key and down arrow
              }
            }}
            value={distribution.distributionThreshold}
            onChange={(e) => handleThresholdChange(e.target.value)}
          />
        </div>
        <div className="threshold-container" style={{ display: 'flex', alignItems: 'center', gap: '0px' }}>
          <label>Fee Percentage:</label>

          <div style={{ display: 'flex', flexDirection: 'row', gap: '5px', alignItems: 'center', position: 'relative' }}>
            <div>
              <input
                type="number"
                step="0.01"
                min="0"
                max="59.99"
                value={feePercentage}
                onChange={(e) => {
                  const value = e.target.value;

                  if (value === "") {
                    setFeePercentage("");
                    return;
                  }

                  const parsed = parseFloat(value);

                  if (!isNaN(parsed) && parsed >= 0 && parsed <= 59.99) {
                    setFeePercentage(parsed);

                    // if (debounceTimer.current) {
                    //   clearTimeout(debounceTimer.current);
                    // }

                    // debounceTimer.current = setTimeout(() => {
                    //   updateFeePercentageAPI(parsed);
                    // }, 1500);
                  }
                }}
                onKeyDown={(e) => {
                  if (["e", "E", "-", "+"].includes(e.key)) {
                    e.preventDefault();
                  }
                }}
                style={{
                  paddingLeft: '8px',
                  paddingRight: '24px',
                  width: '80%',
                  boxSizing: 'border-box',
                  border: '1px solid #ccc',
                  borderRadius: '4px',
                  height: '40px',
                }}
              />
              <span
                style={{
                  position: 'absolute',
                  right: '75px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#555',
                  pointerEvents: 'none',
                }}
              >
                %
              </span>
            </div>
            <button
              onClick={() => {
                const parsed = parseFloat(feePercentage as string);
                if (!isNaN(parsed) && parsed >= 0 && parsed <= 59.99) {
                  updateFeePercentageAPI(parsed);
                }
              }}
              style={{
                padding: '10px 16px',
                marginTop: '0px',
                backgroundColor: '',
                color: '#fff',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '1rem'
              }}
            >
              ✔
            </button>
          </div>

        </div>

      </div>

      <div className="flex pb-[10px] justify-content-end">
        <div>
          <div className="balanceinStx">
            <h1>Master Wallet Balance: {stxBalance?.toFixed(6)} STX</h1>
          </div>
          <div className="balanceinSbtc">
            <h1>Master Wallet Balance: {sbtcBalance?.toFixed(8)} SBTc</h1>
          </div>
        </div>

        <SendGemsHearts />
      </div>
      <table>
        <thead>
          <tr>
            <th>Position</th>
            <th>Percentage</th>
          </tr>
        </thead>
        <tbody>
          {(
            Object.keys(positionLabels) as (keyof Omit<
              DistributionData,
              "distributionThreshold"
            >)[]
          ).map((key, index) => (
            <tr key={key}>
              <td>{positionLabels[key]}</td>
              <td>
                <input
                  type="number"
                  value={distribution[key]}
                  min="0" // ✅ Prevents typing negative values
                  onChange={(e) => handleInputChange(key, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "-" || e.key === "ArrowDown") {
                      e.preventDefault(); // ✅ Blocks minus key and down arrow
                    }
                  }}
                  disabled={disableFields[index]}
                  style={{
                    backgroundColor: disableFields[index] ? "#f8d7da" : "white",
                    cursor: disableFields[index] ? "not-allowed" : "auto",
                    color: "black",
                  }}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* ✅ Save Button */}
      <button onClick={handleSave} disabled={loading}>
        {loading ? "Saving..." : "Save"}
      </button>

      {/* ✅ Warning Message */}
      {disableFields.includes(true) && (
        <p style={{ color: "red", fontWeight: "bold", marginTop: "10px" }}>
          Some positions are disabled because the total reached 100%.
        </p>
      )}

      {/* ✅ Toast Notification Container */}
      <ToastContainer />
    </div>
  );
};

export default AdminPanel;
