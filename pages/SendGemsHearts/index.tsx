import React, { useState } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';

function Index() {
  const [showModal, setShowModal] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [gems, setGems] = useState('');
  const [lifes, setlifes] = useState('');
  const [loading, setLoading] = useState(false);

  const openModal = () => setShowModal(true);
  const closeModal = () => setShowModal(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!walletAddress) {
      toast.info('Please enter a wallet address.');
      return;
    }

    const parsedGems = gems ? parseInt(gems) : 0;
    const parsedLifes = lifes ? parseInt(lifes) : 0;

    if (parsedGems < 0 || parsedLifes < 0) {
      toast.info('Gems and Lifes must be 0 or greater.');
      return;
    }

    try {
      setLoading(true);

      const payload: any = {
        walletAddress,
      };

      if (gems !== '') payload.gems = parsedGems;
      if (lifes !== '') payload.lifes = parsedLifes;

      // const response = await axios.post(
      //   'https://testnet-api.stonezone.gg/auth/admin-purchase',
      //   payload
      // );

      const response = await axios.post(
        'https://api.stonezone.gg/auth/admin-purchase',
        payload
      );

      if (response.status === 200 || response.status === 201) {
        toast.success('Gems and Lifes updated successfully');
        setWalletAddress('');
        setGems('');
        setlifes('');
        closeModal();
      }
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const message =
          typeof err.response?.data?.message === 'string'
            ? err.response.data.message
            : 'Invalid request. Please check your input.';
        toast.error(message);
      } else {
        toast.error('Unexpected error occurred.');
      }
      console.error('Error sending data:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button className="sndbtn bg-blue-400" onClick={openModal}>
        Update Gems and Lifes
      </button>

      {showModal && (
        <div className="modalOverlay">
          <div className="modal">
            <h2 className="heading">Enter Details</h2>
            <form onSubmit={handleSubmit} className="form">
              <div className="formGroup">
                <label className="label">Wallet Address</label>
                <input
                  type="text"
                  value={walletAddress}
                  onChange={(e) => setWalletAddress(e.target.value)}
                  placeholder="Enter wallet address"
                  className="input"
                  required
                />
              </div>

              <div className="formGroup">
                <label className="label">Gems</label>
                <input
                  type="number"
                  value={gems}
                  onChange={(e) => setGems(e.target.value)}
                  placeholder="Enter number of gems"
                  className="input"
                  min="0"
                />
              </div>

              <div className="formGroup">
                <label className="label">Lifes</label>
                <input
                  type="number"
                  value={lifes}
                  onChange={(e) => setlifes(e.target.value)}
                  placeholder="Enter number of lifes"
                  className="input"
                  min="0"
                />
              </div>

              <div className="buttonGroup">
                <button
                  type="submit"
                  className="buttonSubmit"
                  disabled={loading}
                >
                  {loading ? 'Sending...' : 'Send'}
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  className="buttonClose"
                  disabled={loading}
                >
                  Close
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Index;
