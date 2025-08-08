const express = require('express');
const router = express.Router();

const data = {
  federal: [
    "University of Ibadan","University of Lagos","Obafemi Awolowo University","University of Nigeria Nsukka",
    "Ahmadu Bello University","Federal University of Technology Akure","Federal University of Technology Minna",
    "University of Benin","Bayero University Kano","Federal University of Agriculture Abeokuta","University of Ilorin",
    "University of Port Harcourt","Federal University of Technology Owerri","Nnamdi Azikiwe University","University of Calabar",
    "University of Abuja","Usmanu Danfodiyo University","Abubakar Tafawa Balewa University","University of Jos",
    "Michael Okpara University of Agriculture","Federal University Oye-Ekiti","Federal University Dutse",
    "Federal University of Petroleum Resources Effurun","Federal University Lokoja","Federal University Otuoke"
  ],
  state: [
    "Lagos State University","Rivers State University","Ambrose Alli University","Olabisi Onabanjo University",
    "Delta State University","Ekiti State University","Osun State University","Imo State University","Kogi State University",
    "Kwara State University","Enugu State University of Science and Technology","Abia State University","Ebonyi State University",
    "Akwa Ibom State University","Nasarawa State University"
  ],
  private: [
    "Covenant University","Landmark University","Babcock University","Afe Babalola University","Pan-Atlantic University",
    "Redeemer’s University","Bowen University","Igbinedion University","Bells University of Technology",
    "American University of Nigeria","Nile University of Nigeria","Veritas University","Benson Idahosa University",
    "Madonna University","Elizade University","Caleb University","Lead City University","Al-Hikmah University",
    "Mountain Top University","Gregory University"
  ]
};

router.get('/', (req, res) => {
  res.json(data);
});

module.exports = router;
