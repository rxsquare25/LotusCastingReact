import React, { useState, useMemo } from 'react';
import locationData from '../data/location.json';

const StoreLocation: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<any>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const locations: any[] = Array.isArray(locationData) ? locationData : [];

  const filteredLocations = useMemo(() => {
    if (!searchQuery.trim()) return locations.slice(0, 8);
    const q = searchQuery.toLowerCase();
    return locations
      .filter(
        (loc) =>
          String(loc.city || '').toLowerCase().includes(q) ||
          String(loc.pincode || '').toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [searchQuery, locations]);

  return (
    <section className="bg-white rounded-2xl shadow-xl overflow-hidden mx-4 my-8 md:mx-12">
      <div className="flex flex-col lg:flex-row min-h-[420px]">
        <div className="lg:w-1/2 relative overflow-hidden bg-gray-900 flex items-center justify-center p-8 text-white">
          <div className="text-center space-y-3">
            <h3 className="text-2xl md:text-3xl font-bold">SRI CHANDRA JEWEL CRAFTS</h3>
            <p className="text-gray-300 text-sm">
              No:3, Badriveeraswamy Street, Park Town, Chennai, Tamil Nadu 600003
            </p>
          </div>
        </div>

        <div className="lg:w-1/2 bg-gradient-to-br from-gray-50 to-white p-6 md:p-12 flex items-center justify-center">
          <div className="w-full max-w-lg">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 leading-tight mb-6">
              Find your favorite designs<br />
              <span className="text-green-700">at a Store Nearby</span>
            </h2>

            <div className="bg-white rounded-2xl shadow-lg p-5 border border-gray-100 relative">
              <div className="flex items-center border-2 border-gray-200 rounded-xl px-4 py-3 focus-within:border-green-600">
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setShowSuggestions(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  placeholder="Enter Pincode or City"
                  className="flex-1 bg-transparent outline-none text-gray-800 placeholder-gray-500 text-base"
                />
                {selectedLocation && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLocation(null);
                      setSearchQuery('');
                    }}
                    className="text-green-700 font-semibold text-xs uppercase ml-2"
                  >
                    CHANGE
                  </button>
                )}
              </div>

              {showSuggestions && filteredLocations.length > 0 && (
                <ul className="mt-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto divide-y divide-gray-100">
                  {filteredLocations.map((loc, idx) => (
                    <li
                      key={idx}
                      onClick={() => {
                        setSelectedLocation(loc);
                        setSearchQuery(`${loc.city} - ${loc.pincode}`);
                        setShowSuggestions(false);
                      }}
                      className="px-4 py-2.5 hover:bg-gray-50 cursor-pointer flex justify-between items-center text-sm"
                    >
                      <span className="font-medium text-gray-800">{loc.city}</span>
                      <span className="text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full text-xs">
                        {loc.pincode}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {selectedLocation && (
                <div className="mt-4 p-4 bg-green-50 rounded-xl border border-green-200">
                  <p className="text-green-800 font-semibold">{selectedLocation.city}</p>
                  <p className="text-gray-600 text-xs">Pincode: {selectedLocation.pincode}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default StoreLocation;
