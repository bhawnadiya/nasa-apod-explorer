import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import axios from 'axios';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import { Calendar, Image, Info, Loader } from 'lucide-react';

interface APOD {
  date: string;
  title: string;
  explanation: string;
  url: string;
  hdurl?: string;
  media_type: string;
  copyright?: string;
}

const API_BASE_URL = 'http://localhost:3001/api';

const App: React.FC = () => {
  const [apod, setApod] = useState<APOD | null>(null);
  const [gallery, setGallery] = useState<APOD[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<'today' | 'gallery'>('today');

  useEffect(() => {
    fetchTodayAPOD();
    fetchGallery();
  }, []);

  const fetchTodayAPOD = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/apod`);
      setApod(response.data);
      setView('today');
    } catch (error) {
      console.error('Error fetching APOD:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAPODByDate = async (date: Date) => {
    setLoading(true);
    try {
      const dateString = date.toISOString().split('T')[0];
      const response = await axios.get(`${API_BASE_URL}/apod/${dateString}`);
      setApod(response.data);
      setView('today');
    } catch (error) {
      console.error('Error fetching APOD by date:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchGallery = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/apods?count=12`);
      setGallery(response.data);
      setView('gallery');
    } catch (error) {
      console.error('Error fetching gallery:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDateChange = (date: Date | null) => {
    setSelectedDate(date);
    if (date) {
      fetchAPODByDate(date);
    }
  };

  return (
    <Container>
      <Header>
        <Title>
          <Image size={32} />
          NASA APOD Explorer
        </Title>
        <Nav>
          <NavButton 
            active={view === 'today'} 
            onClick={fetchTodayAPOD}
          >
            Today's Photo
          </NavButton>
          <NavButton 
            active={view === 'gallery'} 
            onClick={fetchGallery}
          >
            Gallery
          </NavButton>
        </Nav>
      </Header>

      <Controls>
        <DatePicker
          selected={selectedDate}
          onChange={handleDateChange}
          maxDate={new Date()}
          placeholderText="Select a date"
          customInput={<DatePickerInput />}
        />
      </Controls>

      {loading ? (
        <LoadingContainer>
          <Loader size={48} className="spin" />
          <div>Loading astronomy data...</div>
        </LoadingContainer>
      ) : (
        <Content>
          {view === 'today' && apod && (
            <APODContainer>
              <MediaSection>
                {apod.media_type === 'image' ? (
                  <ImageContainer>
                    <img src={apod.url} alt={apod.title} />
                    {apod.hdurl && (
                      <HDLink href={apod.hdurl} target="_blank" rel="noopener noreferrer">
                        View HD Version
                      </HDLink>
                    )}
                  </ImageContainer>
                ) : (
                  <VideoContainer>
                    <iframe
                      src={apod.url}
                      title={apod.title}
                      allowFullScreen
                    />
                  </VideoContainer>
                )}
              </MediaSection>
              
              <InfoSection>
                <TitleSection>
                  <h2>{apod.title}</h2>
                  <DateBadge>
                    <Calendar size={16} />
                    {new Date(apod.date).toLocaleDateString()}
                  </DateBadge>
                </TitleSection>
                
                {apod.copyright && (
                  <Copyright>© {apod.copyright}</Copyright>
                )}
                
                <Explanation>
                  <InfoHeader>
                    <Info size={20} />
                    <h3>Explanation</h3>
                  </InfoHeader>
                  <p>{apod.explanation}</p>
                </Explanation>
              </InfoSection>
            </APODContainer>
          )}

          {view === 'gallery' && (
            <Gallery>
              {gallery.map((item) => (
                <GalleryItem 
                  key={item.date} 
                  onClick={() => {
                    setSelectedDate(new Date(item.date));
                    setApod(item);
                    setView('today');
                  }}
                >
                  {item.media_type === 'image' ? (
                    <img src={item.url} alt={item.title} />
                  ) : (
                    <VideoThumbnail>
                      <div>🎥 Video</div>
                    </VideoThumbnail>
                  )}
                  <GalleryInfo>
                    <h4>{item.title}</h4>
                    <span>{new Date(item.date).toLocaleDateString()}</span>
                  </GalleryInfo>
                </GalleryItem>
              ))}
            </Gallery>
          )}
        </Content>
      )}
    </Container>
  );
};

// Styled Components
const Container = styled.div`
  min-height: 100vh;
  background: linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%);
  color: white;
`;

const Header = styled.header`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background: rgba(0, 0, 0, 0.3);
  backdrop-filter: blur(10px);

  @media (max-width: 768px) {
    flex-direction: column;
    gap: 1rem;
  }
`;

const Title = styled.h1`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  font-size: 1.8rem;
`;

const Nav = styled.nav`
  display: flex;
  gap: 1rem;
`;

const NavButton = styled.button<{ active: boolean }>`
  padding: 0.5rem 1rem;
  background: ${props => props.active ? 'rgba(255, 255, 255, 0.2)' : 'transparent'};
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 8px;
  color: white;
  cursor: pointer;
  transition: all 0.3s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.1);
  }
`;

const Controls = styled.div`
  padding: 1rem 2rem;
  display: flex;
  justify-content: center;
`;

const DatePickerInput = styled.input`
  padding: 0.5rem 1rem;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.1);
  color: white;
  backdrop-filter: blur(10px);

  &::placeholder {
    color: rgba(255, 255, 255, 0.7);
  }
`;

const LoadingContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4rem;
  gap: 1rem;

  .spin {
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
`;

const Content = styled.main`
  padding: 2rem;
  max-width: 1400px;
  margin: 0 auto;
`;

const APODContainer = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  padding: 2rem;
  backdrop-filter: blur(10px);

  @media (max-width: 1024px) {
    grid-template-columns: 1fr;
  }
`;

const MediaSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

const ImageContainer = styled.div`
  position: relative;
  border-radius: 12px;
  overflow: hidden;

  img {
    width: 100%;
    height: auto;
    display: block;
    transition: transform 0.3s ease;

    &:hover {
      transform: scale(1.02);
    }
  }
`;

const HDLink = styled.a`
  position: absolute;
  bottom: 1rem;
  right: 1rem;
  padding: 0.5rem 1rem;
  background: rgba(0, 0, 0, 0.7);
  color: white;
  text-decoration: none;
  border-radius: 6px;
  transition: background 0.3s ease;

  &:hover {
    background: rgba(0, 0, 0, 0.9);
  }
`;

const VideoContainer = styled.div`
  position: relative;
  padding-bottom: 56.25%; /* 16:9 aspect ratio */
  height: 0;
  border-radius: 12px;
  overflow: hidden;

  iframe {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    border: none;
  }
`;

const InfoSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
`;

const TitleSection = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;

  h2 {
    margin: 0;
    font-size: 1.8rem;
    line-height: 1.2;
  }

  @media (max-width: 768px) {
    flex-direction: column;
  }
`;

const DateBadge = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  font-size: 0.9rem;
  white-space: nowrap;
`;

const Copyright = styled.div`
  font-style: italic;
  opacity: 0.8;
`;

const Explanation = styled.div`
  line-height: 1.6;
`;

const InfoHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1rem;

  h3 {
    margin: 0;
  }
`;

const Gallery = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1.5rem;
`;

const GalleryItem = styled.div`
  background: rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s ease;
  backdrop-filter: blur(10px);

  &:hover {
    transform: translateY(-4px);
    background: rgba(255, 255, 255, 0.15);
  }

  img {
    width: 100%;
    height: 200px;
    object-fit: cover;
  }
`;

const VideoThumbnail = styled.div`
  width: 100%;
  height: 200px;
  background: rgba(0, 0, 0, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
`;

const GalleryInfo = styled.div`
  padding: 1rem;

  h4 {
    margin: 0 0 0.5rem 0;
    font-size: 1rem;
    line-height: 1.3;
  }

  span {
    font-size: 0.9rem;
    opacity: 0.8;
  }
`;

export default App;