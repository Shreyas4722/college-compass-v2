const MESSAGES = {
  1: 'Location access is blocked. Allow it in your browser, or choose a starting place.',
  2: 'Your device couldn’t find its position. Choose a starting place instead.',
  3: 'Finding your position took too long. Try again outdoors, or choose a starting place.',
}

export function locate() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('This browser can’t share its location. Choose a starting place.'))
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ at: [coords.latitude, coords.longitude], accuracy: Math.round(coords.accuracy) }),
      (err) => reject(new Error(MESSAGES[err.code])),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
    )
  })
}
