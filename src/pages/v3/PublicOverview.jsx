import { useRef, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { photoPreviewUrl } from '../../utils/photoCompression.js';
import { publicRoomPhotos } from '../../utils/cleanlinessPhotos.js';
import {cleanlinessDailyBody, cleanlinessDailyCss, fitCleanlinessSheet, prepareCleanlinessImages} from '../../../shared/cleanlinessDailyLayout.mjs';
import {cleanlinessPdfFilename,printWithFilename} from '../../../shared/cleanlinessPdfFilename.mjs';
import {getAdminExportHeaders} from '../../utils/auth.js';

function thaiDate(value) {
  return new Intl.DateTimeFormat('th-TH', { dateStyle: 'long', timeZone: 'Asia/Bangkok' }).format(new Date(`${value}T12:00:00+07:00`));
}

function statusLabel(status) {
  if (status === 'present') return 'เข้าทำเวร';
  if (status === 'activity') return 'ไปกิจกรรม';
  if (status === 'absent') return 'ไม่เข้าทำเวร';
  return 'รอข้อมูลเวร';
}

function displayScore(value) {
  return value == null ? '—' : Number(value).toFixed(1);
}

export default function PublicOverview({ data, loading, error, date, onDateChange, onRefresh, navigate, isAdmin = false }) {
  const [activePhoto, setActivePhoto] = useState(null);
  const printRef=useRef(null);
  const [printError,setPrintError]=useState('');
  const [printing,setPrinting]=useState(false);
  const dutyTeam = data?.scheduledTeam || null;
  const score = data?.score || null;
  const rooms = data?.rooms || [];
  const combinedScore = score?.cleanliness_score == null || score?.attendance_score == null ? null : Number(score.cleanliness_score) + Number(score.attendance_score);

  async function printDaily(){
    if(!isAdmin)return;
    setPrinting(true);setPrintError('');
    const node=printRef.current;
    try{
      await getAdminExportHeaders();
      await document.fonts.ready;
      await prepareCleanlinessImages(node);
      node.classList.add('clean-measuring');
      if(!fitCleanlinessSheet(node.querySelector('.clean-sheet')))throw new Error('รายละเอียดมีมากเกินหนึ่งหน้า กรุณาย่อหมายเหตุในรายงานก่อนส่งออก');
      node.classList.remove('clean-measuring');
      printWithFilename(window,cleanlinessPdfFilename(date,dutyTeam));
    }catch(error){setPrintError(error.message);}
    finally{node.classList.remove('clean-measuring');setPrinting(false);}
  }

  if (error) return <div className="page-container public-page"><section className="empty-panel tall" role="alert"><span className="empty-icon"><Icon name="refresh" /></span><h1>เชื่อมต่อข้อมูลไม่สำเร็จ</h1><p>ยังไม่สามารถยืนยันตารางเวรและคะแนนของวันที่เลือกได้ กรุณาลองใหม่อีกครั้ง</p><div className="hero-actions"><label className="date-control"><Icon name="calendar" /><input aria-label="วันที่ตรวจสอบเวร" type="date" value={date} onChange={event => onDateChange(event.target.value)} /></label><button className="button button-primary" type="button" onClick={() => onRefresh()}>ลองเชื่อมต่ออีกครั้ง</button></div></section></div>;

  return (
    <div className="page-container public-page">
      <section className="hero-panel public-hero">
        <div className="hero-copy">
          <span className="eyebrow"><span className="status-dot" /> ผลเวรประจำวัน</span>
          <h1>{dutyTeam ? <><span>เวรของ</span><br /><em>{dutyTeam.short_name}</em></> : <>เลือกวันที่<br /><em>เพื่อตรวจสอบเวร</em></>}</h1>
          <p>{dutyTeam ? `ติดตามข้อมูล รูปภาพ และผลประเมินของ${dutyTeam.name}ที่อัปเดตแบบ Real-time` : 'ระบบจะแสดงคณะสีและพื้นที่ตามตารางเวรของวันที่เลือก'}</p>
          <div className="hero-actions">
            <label className="date-control">
              <Icon name="calendar" />
              <input type="date" value={date} disabled={printing} onInput={(event) => onDateChange(event.currentTarget.value)} onChange={(event) => onDateChange(event.target.value)} />
            </label>
            <button className="button button-secondary" type="button" onClick={onRefresh}><Icon name="refresh" /> รีเฟรช</button>
            {isAdmin&&<button className="button button-secondary" type="button" onClick={printDaily} disabled={loading||printing||data?.date!==date}>ส่งออก PDF</button>}
          </div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="sun-orb" />
          <div className="leaf leaf-one" />
          <div className="leaf leaf-two" />
          <div className="hero-score"><small>ประจำวันที่</small><strong>{thaiDate(date)}</strong><span>{dutyTeam ? `${dutyTeam.short_name} · ${rooms.length} พื้นที่ · อัปเดตสด` : 'ไม่มีคณะเข้าเวรตามตาราง'}</span></div>
        </div>
      </section>

      {printError?<div className="global-error" role="alert">{printError}</div>:null}

      {loading ? <div className="room-card-grid public-loading-grid">{[1, 2, 3].map((item) => <div className="room-card-skeleton" key={item} />)}</div> : dutyTeam ? <>
        <section className="duty-overview" style={{ '--team': dutyTeam.accent_color, '--team-soft': dutyTeam.soft_color }}>
          <div className="duty-team-copy"><span className="duty-team-mark" /><div><small>คณะสีที่เข้าเวร</small><h2>{dutyTeam.short_name}</h2><p>{dutyTeam.color_name}</p></div></div>
          <div className="duty-score-strip">
            <span><small>ความสะอาด</small><strong>{displayScore(score?.cleanliness_score)}<i>/10</i></strong></span>
            <span><small>การบริหารจัดการ</small><strong>{displayScore(score?.attendance_score)}<i>/10</i></strong></span>
            <span className="total"><small>รวม</small><strong>{displayScore(combinedScore)}<i>/20</i></strong></span>
          </div>
        </section>

        <section className="section-block results-section photo-results-section">
          <div className="section-heading"><div><span className="eyebrow">ภาพผลการปฏิบัติงาน</span><h2>พื้นที่ในความรับผิดชอบ</h2></div><span className="count-badge">{rooms.length} พื้นที่</span></div>
          {rooms.length ? <div className="room-card-grid">
            {rooms.map((room) => {
              const photos = publicRoomPhotos(room);
              const imageUrl = photos[0] || null;
              const thumbnailUrl = imageUrl === room.legacy_public_url && room.legacy_thumbnail_url ? room.legacy_thumbnail_url : photoPreviewUrl(imageUrl);
              const roomCombined = room.cleanliness_score == null || room.attendance_score == null ? null : Number(room.cleanliness_score) + Number(room.attendance_score);
              return <article className="room-result-card" key={room.id} style={{ '--team': dutyTeam.accent_color, '--team-soft': dutyTeam.soft_color }}>
                {imageUrl ? <button className="room-photo-frame" type="button" onClick={() => setActivePhoto({ url: imageUrl, label: room.room_label })} aria-label={`ดูภาพ ${room.room_label} ขนาดใหญ่`}><img src={thumbnailUrl} alt={`ภาพพื้นที่ ${room.room_label}`} loading="lazy" /><span><Icon name="sparkle" size={16} /> ดูภาพใหญ่ · {photos.length} รูป</span></button> : <div className="room-photo-frame room-photo-placeholder"><span className="empty-icon"><Icon name="sparkle" /></span><strong>ยังไม่มีรูปภาพ</strong></div>}
                {photos.length > 1 ? <div className="room-photo-thumbnails" aria-label={`รูปทั้งหมด ห้อง ${room.room_label}`}>{photos.map((url, index) => <button type="button" key={url} onClick={() => setActivePhoto({ url, label: `${room.room_label} · รูป ${index + 1}/${photos.length}` })} aria-label={`ดูรูปที่ ${index + 1} ห้อง ${room.room_label}`}><img src={photoPreviewUrl(url)} alt={`ภาพพื้นที่ ${room.room_label} รูปที่ ${index + 1}`} loading="lazy" /><span>{index + 1}</span></button>)}</div> : null}
                <div className="room-result-body">
                  <div className="room-card-title"><div><span className="area-code">{room.area_code}</span><h3><small>ห้อง</small>{room.room_label}</h3><p className="room-area-name"><strong>พื้นที่</strong><span>{room.area_name}</span></p></div><span className={`status-chip ${room.duty_status}`}>{statusLabel(room.duty_status)}</span></div>
                  <div className="room-score-row"><span><small>ความสะอาด</small><strong>{displayScore(room.cleanliness_score)}</strong></span><span><small>บริหารจัดการ</small><strong>{displayScore(room.attendance_score)}</strong></span><span className="total"><small>รวม</small><strong>{displayScore(roomCombined)}</strong></span></div>
                  <p>{room.reason_summary || room.note || 'ไม่มีหมายเหตุเพิ่มเติม'}</p>
                </div>
              </article>;
            })}
          </div> : <div className="empty-panel"><span className="empty-icon"><Icon name="sparkle" size={28} /></span><h3>ยังไม่ได้กำหนดพื้นที่</h3><p>ผู้ดูแลระบบสามารถกำหนดพื้นที่รับผิดชอบให้คณะเวรได้ในหน้าจัดการระบบ</p><button className="button button-text" type="button" onClick={() => navigate('/login')}>เข้าสู่พื้นที่ทำงาน <Icon name="arrow" /></button></div>}
        </section>
      </> : <section className="section-block"><div className="empty-panel tall"><span className="empty-icon"><Icon name="calendar" /></span><h2>วันนี้ไม่มีคณะเข้าเวร</h2><p>อาจเป็นวันหยุด วันเสาร์–อาทิตย์ หรือมีการตั้งค่างดเวรสำหรับวันที่เลือก</p></div></section>}

      {activePhoto ? <div className="photo-lightbox" role="dialog" aria-modal="true" aria-label={`ภาพพื้นที่ ${activePhoto.label}`} onClick={() => setActivePhoto(null)}>
        <button className="photo-lightbox-close" type="button" onClick={() => setActivePhoto(null)} aria-label="ปิดภาพขนาดใหญ่">×</button>
        <figure onClick={(event) => event.stopPropagation()}><img src={activePhoto.url} alt={`ภาพพื้นที่ ${activePhoto.label}`} /><figcaption>{activePhoto.label}</figcaption></figure>
      </div> : null}
      {isAdmin&&<><style>{`${cleanlinessDailyCss}
        .clean-print{display:none}
        .clean-print.clean-measuring{display:block;position:fixed;left:-10000px;top:0;width:190mm}
        @media print{
          @page{size:A4 portrait;margin:10mm}
          html,body,#root,.app-shell,.app-shell>main{margin:0!important;padding:0!important;background:#fff!important;width:100%!important;min-height:0!important}
          .app-header,.topbar,.app-footer,.mobile-nav,.global-error,.photo-lightbox{display:none!important}
          .public-page{width:190mm!important;margin:0!important;padding:0!important;max-width:none!important}
          .public-page>:not(.clean-print){display:none!important}
          .public-page>.clean-print{display:block!important;position:static!important}
          .clean-sheet{-webkit-print-color-adjust:exact;print-color-adjust:exact}
        }`}</style>
      <div className="clean-print" aria-hidden="true" ref={printRef} dangerouslySetInnerHTML={{__html:cleanlinessDailyBody({date,overview:data||{},supabaseUrl:import.meta.env.VITE_SUPABASE_URL})}} /></>}
    </div>
  );
}
